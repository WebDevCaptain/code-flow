import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  CollaborationSession,
  CollaborationSessionDocument,
} from './schemas/collaboration-session.schema';

@Injectable()
export class CollaborationService {
  constructor(
    @InjectModel(CollaborationSession.name)
    private sessionModel: Model<CollaborationSessionDocument>,
  ) {}

  async startSession(
    snippetId: string,
    userId: string,
  ): Promise<CollaborationSession> {
    // Ensure only one active session per snippet (endedAt is null)
    let session = await this.sessionModel.findOne({ snippetId, endedAt: null });
    if (!session) {
      // session = new this.sessionModel({ snippetId, participants: [userId] });
      session = await this.sessionModel.create({
        snippetId,
        participants: [userId],
      });
    } else {
      // Add participant if not already added
      if (!session.participants.some((p) => p.toString() === userId)) {
        session.participants.push(new Types.ObjectId(userId));
        await session.save();
      }
    }
    return session;
  }

  async endSession(snippetId: string): Promise<CollaborationSession> {
    const session = await this.sessionModel.findOneAndUpdate(
      { snippetId, endedAt: null },
      { endedAt: new Date() },
      { new: true },
    );

    if (!session) {
      throw new Error(`No active session found for snippet ${snippetId}`);
    }

    return session;
  }

  async addParticipant(
    snippetId: string,
    userId: string,
  ): Promise<CollaborationSession> {
    const session = await this.sessionModel.findOne({
      snippetId,
      endedAt: null,
    });
    if (session && !session.participants.some((p) => p.toString() === userId)) {
      session.participants.push(new Types.ObjectId(userId));
      await session.save();
    }

    if (!session) {
      throw new Error(`No active session found for snippet ${snippetId}`);
    }

    return session;
  }

  async removeParticipant(
    snippetId: string,
    userId: string,
  ): Promise<CollaborationSession> {
    const session = await this.sessionModel.findOne({
      snippetId,
      endedAt: null,
    });
    if (session) {
      session.participants = session.participants.filter(
        (participant) => participant.toString() !== userId,
      );
      await session.save();
    }

    if (!session) {
      throw new Error(`No active session found for snippet ${snippetId}`);
    }

    return session;
  }
}
