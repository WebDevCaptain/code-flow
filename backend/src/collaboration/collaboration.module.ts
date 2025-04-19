import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  CollaborationSession,
  CollaborationSessionSchema,
} from './schemas/collaboration-session.schema';
import { CollaborationGateway } from './collaboration.gateway';
import { CollaborationService } from './collaboration.service';
import { CrdtService } from './crdt.service';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { UsersModule } from '../users/users.module';
import { SnippetsModule } from '../snippets/snippets.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CollaborationSession.name, schema: CollaborationSessionSchema },
    ]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: process.env.JWT_TOKEN_EXPIRATION },
    }),
    UsersModule,
    SnippetsModule,
  ],
  providers: [CollaborationGateway, CollaborationService, CrdtService],
  exports: [CollaborationService],
})
export class CollaborationModule {}
