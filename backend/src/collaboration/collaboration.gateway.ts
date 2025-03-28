/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/require-await */
import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { CollaborationService } from './collaboration.service';
import { CrdtService } from './crdt.service';
import { Socket } from 'socket.io';
import { UseGuards, Logger } from '@nestjs/common';
import { WsJwtGuard } from '../auth/ws-jwt.guard';
import { SnippetsService } from '../snippets/snippets.service';

@WebSocketGateway({ cors: true })
@UseGuards(WsJwtGuard)
export class CollaborationGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  private logger = new Logger('CollaborationGateway');
  // In-memory CRDT state per snippet session (keyed by snippetId)
  private sessionStates: Map<string, string> = new Map();

  constructor(
    private readonly collaborationService: CollaborationService,
    private readonly crdtService: CrdtService,
    private readonly snippetsService: SnippetsService, // to check snippet collaborators
  ) {}

  async handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
    // WsJwtGuard attaches user info to client.user
  }

  async handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
    // (Optional) You could remove the client from any sessions here.
  }

  /**
   * Client event: joinSession
   * Payload: { snippetId: string }
   * Only users who are collaborators on the snippet are allowed to join.
   */
  @SubscribeMessage('joinSession')
  async handleJoinSession(
    @MessageBody() data: { snippetId: string },
    @ConnectedSocket() client: Socket,
  ) {
    // @ts-expect-error-error
    console.log('Joining session', data, client.user.sub);
    // @ts-expect-error-error
    const userId = client.user.sub;
    // Verify that the user is a collaborator on the snippet
    const snippet = await this.snippetsService.findOne(data.snippetId);
    if (!snippet.collaborators.some((collab) => collab.toString() === userId)) {
      client.emit('error', {
        message: 'Not authorized to join session for this snippet',
      });
      client.disconnect();
      return;
    }
    // Start (or join) the session in the DB.
    const session = await this.collaborationService.startSession(
      data.snippetId,
      userId,
    );
    // Join the WebSocket room for this snippet.
    await client.join(data.snippetId);
    // Send the current CRDT state (or empty if none) to the client.
    const state = this.sessionStates.get(data.snippetId) || '';
    client.emit('sessionState', { state, sessionId: session.sessionId });
    this.logger.log(
      `User ${userId} joined session for snippet ${data.snippetId}`,
    );
  }

  /**
   * Client event: edit
   * Payload: { snippetId: string, operation: any }
   * Processes an edit operation using CRDT and broadcasts the update.
   */
  @SubscribeMessage('edit')
  async handleEdit(
    @MessageBody() data: { snippetId: string; operation: any },
    @ConnectedSocket() client: Socket,
  ) {
    console.log('Editing collaboration', data);

    const snippetId = data.snippetId;
    const currentState = this.sessionStates.get(snippetId) || '';
    // Apply the operation via our basic CRDT service.
    const newState = this.crdtService.applyOperation(
      currentState,
      data.operation,
    );
    this.sessionStates.set(snippetId, newState);
    // Broadcast the update to all clients in the room (except sender).
    client
      .to(snippetId)
      .emit('sessionUpdate', { state: newState, operation: data.operation });
  }

  /**
   * Client event: leaveSession
   * Payload: { snippetId: string }
   * Removes the user from the session.
   */
  @SubscribeMessage('leaveSession')
  async handleLeaveSession(
    @MessageBody() data: { snippetId: string },
    @ConnectedSocket() client: Socket,
  ) {
    // @ts-expect-error-error
    const userId = client.user.sub;
    await this.collaborationService.removeParticipant(data.snippetId, userId);
    await client.leave(data.snippetId);
    client.emit('leftSession', { message: 'Left the session' });
    this.logger.log(
      `User ${userId} left session for snippet ${data.snippetId}`,
    );
  }

  /**
   * Client event: endSession
   * Payload: { snippetId: string }
   * Ends the session (e.g. when the snippet owner or an authorized collaborator ends it).
   */
  @SubscribeMessage('endSession')
  async handleEndSession(
    @MessageBody() data: { snippetId: string },
    @ConnectedSocket() client: Socket,
  ) {
    // (Authorization check could be added here.)
    const session = await this.collaborationService.endSession(data.snippetId);
    // Clear in-memory state.
    this.sessionStates.delete(data.snippetId);
    // Notify all clients in the room that the session has ended.
    client.to(data.snippetId).emit('sessionEnded', { session });
    client.emit('sessionEnded', { session });
    this.logger.log(`Session for snippet ${data.snippetId} ended`);
  }
}
