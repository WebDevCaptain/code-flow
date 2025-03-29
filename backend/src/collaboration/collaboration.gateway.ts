/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/require-await */
import {
  WebSocketGateway,
  // SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { CollaborationService } from './collaboration.service';
import { CrdtService } from './crdt.service';
// import { Socket } from 'socket.io';
import { WebSocket } from 'ws';
import { UseGuards, Logger } from '@nestjs/common';
import { WsJwtGuard } from '../auth/ws-jwt.guard';
import { SnippetsService } from '../snippets/snippets.service';
import { JwtService } from '@nestjs/jwt';

interface WebSocketWithUser extends WebSocket {
  user: any;
  req: any;
  upgradeReq: any;
}

@WebSocketGateway({ cors: true, path: '/' })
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
    private jwtService: JwtService,
  ) {}

  handleConnection(client: WebSocketWithUser) {
    // Extract token from query parameters or headers.
    console.log(
      'client in gateway',
      client.readyState,
      client?.upgradeReq?.user,
      client?.req?.user,
    );

    // try {
    //   const payload = this.jwtService.verify(token, {
    //     secret: process.env.JWT_SECRET,
    //   });

    //   client.user = payload;
    // } catch (error) {
    //   console.log(error);
    //   client.send(JSON.stringify({ event: 'error', message: 'Invalid token' }));
    //   client.close();
    //   return;
    // }
    // this.logger.log(`Client connected: ${client.OPEN}`);
    // // Attach a custom listener for messages.
    // client.on('message', (message: string) => {
    //   this.handleMessage(client, message);
    // });
  }

  async handleDisconnect(client: any) {
    this.logger.log(`Client disconnected: ${client.id}`);
    // (Optional) You could remove the client from any sessions here.
  }

  private async handleMessage(client: any, message: string) {
    let data;
    try {
      data = JSON.parse(message);
    } catch (error) {
      console.error(error);
      client.send(JSON.stringify({ event: 'error', message: 'Invalid JSON' }));
      return;
    }

    const event = data.event;
    switch (event) {
      case 'joinSession':
        await this.handleJoinSession(data, client);
        break;
      // case 'sync':
      //   await this.handleSync(data, client);
      //   break;
      case 'leaveSession':
        await this.handleLeaveSession(data, client);
        break;
      case 'endSession':
        await this.handleEndSession(data, client);
        break;
      default:
        client.send(
          JSON.stringify({ event: 'error', message: 'Unknown event' }),
        );
    }
  }

  /**
   * Client event: joinSession
   * Payload: { snippetId: string }
   * Only users who are collaborators on the snippet are allowed to join.
   */
  // @SubscribeMessage('joinSession')
  async handleJoinSession(
    @MessageBody() data: { snippetId: string },
    @ConnectedSocket() client: any,
  ) {
    console.log('Joining session', data);

    return;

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
  // @SubscribeMessage('edit')
  async handleEdit(
    @MessageBody() data: { snippetId: string; operation: any },
    @ConnectedSocket() client: any,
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
  // @SubscribeMessage('leaveSession')
  async handleLeaveSession(
    @MessageBody() data: { snippetId: string },
    @ConnectedSocket() client: any,
  ) {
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
  // @SubscribeMessage('endSession')
  async handleEndSession(
    @MessageBody() data: { snippetId: string },
    @ConnectedSocket() client: any,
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
