import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type CollaborationSessionDocument = CollaborationSession & Document;

@Schema({ timestamps: { createdAt: 'startedAt', updatedAt: false } })
export class CollaborationSession {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Snippet' })
  snippetId: Types.ObjectId;

  // Participants are stored as an array of user ObjectIds.
  @Prop({ type: [Types.ObjectId], ref: 'User', default: [] })
  participants: Types.ObjectId[];

  // Optional session identifier
  @Prop()
  sessionId: string;

  // [NOTE]: When null the session is ongoing.
  @Prop({ default: null })
  endedAt: Date;
}

export const CollaborationSessionSchema =
  SchemaFactory.createForClass(CollaborationSession);
