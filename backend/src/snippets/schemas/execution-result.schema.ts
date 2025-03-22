import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ExecutionResultDocument = ExecutionResult & Document;

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class ExecutionResult {
  // @Prop({ type: Types.ObjectId, auto: true })
  // _id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Snippet', required: true, unique: true })
  snippetId: Types.ObjectId;

  @Prop({ required: true })
  result: string;

  @Prop({ required: true })
  status: string; // could be `success`, `error`, `timeout`, `pending`

  @Prop()
  executionTime: number; // in ms
}

export const ExecutionResultSchema =
  SchemaFactory.createForClass(ExecutionResult);
