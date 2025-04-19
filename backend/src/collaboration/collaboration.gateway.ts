import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketServer,
} from '@nestjs/websockets';
import { UseGuards, Logger } from '@nestjs/common';
import { Socket, Server } from 'socket.io';
import * as Y from 'yjs';
import { Buffer } from 'buffer';

import { CollaborationService } from './collaboration.service';
import { CrdtService } from './crdt.service';
import { WsJwtGuard } from '../auth/ws-jwt.guard';
import { SnippetsService } from '../snippets/snippets.service';

// Extend Socket type to include user info
declare module 'socket.io' {
  interface Socket {
    user: { userId: string };
  }
}

@WebSocketGateway({ cors: true })
@UseGuards(WsJwtGuard)
export class CollaborationGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  private logger = new Logger('CollaborationGateway');
  @WebSocketServer()
  private readonly server!: Server;

  constructor(
    private readonly collaborationService: CollaborationService,
    private readonly crdtService: CrdtService,
    private readonly snippetsService: SnippetsService, // to check snippet collaborators
  ) {}

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
    // WsJwtGuard attaches user info to client.user
  }

  handleDisconnect(client: Socket) {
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
    const userId: string = client.user.userId;
    // Verify that the user is a collaborator on the snippet or the owner.
    const snippet = await this.snippetsService.findOne(data.snippetId, userId);
    if (
      !snippet.collaborators.some(
        (collab) => collab._id.toString() === userId,
      ) &&
      snippet.ownerId.toString() !== userId &&
      !snippet.isPublic
    ) {
      client.emit('error', {
        message: 'Not authorized to join session for this snippet',
      });
      console.error('Not authorized to join session for this snippet');
      client.disconnect();
      return;
    }
    // Start (or join) the session in the DB.
    const session = await this.collaborationService.startSession(
      data.snippetId,
      userId,
    );

    await client.join(data.snippetId);

    const activeUserIds = await this.getActiveUsers(data.snippetId);

    // Initialize or get the Y.Doc for the snippet using the snippet content from DB.
    const doc = this.crdtService.getDoc(data.snippetId, snippet.content);
    // Encode the current state as an update and send it to the client.
    const update = Y.encodeStateAsUpdate(doc);

    client.emit('sessionState', {
      update: Buffer.from(update).toString('base64'),
      sessionId: session.snippetId,
      activeUsers: activeUserIds,
    });

    this.logger.log(
      `User ${userId} joined session for snippet ${data.snippetId}`,
    );

    this.server.in(data.snippetId).emit('activeUsers', {
      activeUsers: activeUserIds,
    });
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
    const userId: string = client.user.userId;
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
    await this.snippetsService.update(
      snippetId,
      { content: newContent },
      userId,
    );

    const activeUserIds = await this.getActiveUsers(snippetId);

    // Broadcast the update to all clients in the room except the sender.
    client.to(snippetId).emit('sessionUpdate', {
      update: data.update,
      activeUsers: activeUserIds,
    });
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

  private async getActiveUsers(snippetId: string): Promise<string[]> {
    const sockets = (await this.server
      .in(snippetId)
      .fetchSockets()) as unknown as Socket[];

    return sockets.map((s) => s.user.userId);
  }
}
