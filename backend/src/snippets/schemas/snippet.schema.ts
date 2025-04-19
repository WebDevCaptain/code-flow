import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document, FilterQuery, Types } from 'mongoose';
import { User, UserDocument } from '../../users/schemas/user.schema';

export type SnippetDocument = Snippet & Document;

@Schema({ timestamps: true })
export class Snippet {
  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  content: string;

  @Prop({ required: true })
  language: string; // e.g 'python' or 'javascript'

  @Prop({ type: Types.ObjectId, ref: User.name, required: true })
  ownerId: Types.ObjectId;

  @Prop({ default: false })
  isPublic: boolean; // public snippets are visible to all users and can be forked

  // Only these users can join a collaborative session for this snippet
  @Prop({
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: User.name }],
    default: [],
  })
  collaborators: UserDocument[];
}

export const SnippetSchema = SchemaFactory.createForClass(Snippet);

SnippetSchema.index({ collaborators: 1 });

export type SnippetFilter = FilterQuery<SnippetDocument>;
