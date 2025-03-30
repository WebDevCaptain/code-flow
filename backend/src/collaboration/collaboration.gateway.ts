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
import * as Y from 'yjs';
import { Buffer } from 'buffer';

@WebSocketGateway({ cors: true })
@UseGuards(WsJwtGuard)
export class CollaborationGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  private logger = new Logger('CollaborationGateway');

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
  }

  /**
   * Client event: joinSession
   * Payload: { snippetId: string }
   */
  @SubscribeMessage('joinSession')
  async handleJoinSession(
    @MessageBody() data: { snippetId: string },
    @ConnectedSocket() client: Socket,
  ) {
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

    await client.join(data.snippetId);
    // Initialize or get the Y.Doc for the snippet using the snippet content from DB.
    const doc = this.crdtService.getDoc(data.snippetId, snippet.content);
    // Encode the current state as an update and send it to the client.
    const update = Y.encodeStateAsUpdate(doc);
    client.emit('sessionState', {
      update: Buffer.from(update).toString('base64'),
      sessionId: session.snippetId,
    });
    this.logger.log(
      `User ${userId} joined session for snippet ${data.snippetId}`,
    );
  }

  /**
   * Client event: edit
   * Payload: { snippetId: string, update: string }
   * Expects 'update' to be a base64 encoded Yjs update.
   */
  @SubscribeMessage('edit')
  async handleEdit(
    @MessageBody() data: { snippetId: string; update: string },
    @ConnectedSocket() client: Socket,
  ) {
    const snippetId = data.snippetId;
    // Apply the update to the Y.Doc.
    try {
      this.crdtService.applyUpdate(snippetId, data.update);
    } catch (err) {
      this.logger.error('Failed to apply update via Yjs');
      this.logger.error(err);
      return;
    }
    // Retrieve the updated content from the Y.Doc.
    const newContent = this.crdtService.getCurrentContent(snippetId);
    // Update the snippet in MongoDB.
    await this.snippetsService.update(snippetId, { content: newContent });
    // Broadcast the update to all clients in the room except the sender.
    client.to(snippetId).emit('sessionUpdate', { update: data.update });
  }

  /**
   * Client event: endSession
   * Payload: { snippetId: string }
   */
  @SubscribeMessage('endSession')
  async handleEndSession(
    @MessageBody() data: { snippetId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const session = await this.collaborationService.endSession(data.snippetId);
    // Remove the Y.Doc from memory.
    this.crdtService.removeDoc(data.snippetId);
    client.to(data.snippetId).emit('sessionEnded', { session });
    client.emit('sessionEnded', { session });
    this.logger.log(`Session for snippet ${data.snippetId} ended`);
  }
}
