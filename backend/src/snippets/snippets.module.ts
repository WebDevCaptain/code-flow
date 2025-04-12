import { Module } from '@nestjs/common';
import { SnippetsController } from './snippets.controller';
import { SnippetsService } from './snippets.service';
import { MongooseModule } from '@nestjs/mongoose';
import { Snippet, SnippetSchema } from './schemas/snippet.schema';
import {
  ExecutionResult,
  ExecutionResultSchema,
} from './schemas/execution-result.schema';
import { ExecutionService } from 'src/execution/execution.service';
import { UsersModule } from 'src/users/users.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Snippet.name, schema: SnippetSchema },
      {
        name: ExecutionResult.name,
        schema: ExecutionResultSchema,
      },
    ]),
    UsersModule,
  ],
  controllers: [SnippetsController],
  providers: [SnippetsService, ExecutionService],
  exports: [SnippetsService],
})
export class SnippetsModule {}
