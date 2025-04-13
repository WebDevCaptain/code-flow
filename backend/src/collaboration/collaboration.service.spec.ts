import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { CollaborationService } from './collaboration.service';
import { Model, Types } from 'mongoose';
import {
  CollaborationSession,
  CollaborationSessionDocument,
} from './schemas/collaboration-session.schema';

describe('CollaborationService', () => {
  let service: CollaborationService;
  let sessionModel: jest.Mocked<Model<CollaborationSessionDocument>>;

  const snippetId = 'snippet123';
  const userId = new Types.ObjectId().toString();

  const mockSession = {
    snippetId,
    participants: [new Types.ObjectId(userId)],
    endedAt: null,
    save: jest.fn().mockResolvedValue(true),
  };

  const createSpy = jest.fn().mockResolvedValue(mockSession);

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CollaborationService,
        {
          provide: getModelToken(CollaborationSession.name),
          useValue: {
            findOne: jest.fn(),
            findOneAndUpdate: jest.fn(),
            create: createSpy,
          },
        },
      ],
    }).compile();

    service = module.get<CollaborationService>(CollaborationService);
    sessionModel = module.get(getModelToken(CollaborationSession.name));
  });

  afterEach(() => jest.clearAllMocks());

  describe('startSession', () => {
    it('should create a new session if none is active', async () => {
      (sessionModel.findOne as jest.Mock).mockResolvedValue(null);

      const result = await service.startSession(snippetId, userId);
      expect(result.snippetId).toBe(mockSession.snippetId);
      expect(createSpy).toHaveBeenCalled();
    });

    it('should add participant if not already present', async () => {
      const existingSession = {
        ...mockSession,
        participants: [],
        save: jest.fn().mockResolvedValue(true),
      };
      (sessionModel.findOne as jest.Mock).mockResolvedValue(existingSession);

      const result = await service.startSession(snippetId, userId);
      expect(result.participants).toContainEqual(expect.any(Types.ObjectId));
      expect(existingSession.save).toHaveBeenCalled();
    });

    it('should return session if participant already exists', async () => {
      (sessionModel.findOne as jest.Mock).mockResolvedValue(mockSession);
      const result = await service.startSession(snippetId, userId);
      expect(result.snippetId).toEqual(snippetId);
      expect(mockSession.save).not.toHaveBeenCalled(); // No save if participant already there
    });
  });

  describe('endSession', () => {
    it('should set endedAt and return updated session', async () => {
      const now = new Date();
      const endedSession = { ...mockSession, endedAt: now };
      (sessionModel.findOneAndUpdate as jest.Mock).mockResolvedValue(
        endedSession,
      );

      const result = await service.endSession(snippetId);
      expect(result.endedAt).toEqual(now);
    });

    it('should throw if no session found', async () => {
      (sessionModel.findOneAndUpdate as jest.Mock).mockResolvedValue(null);
      await expect(service.endSession(snippetId)).rejects.toThrow(
        `No active session found for snippet ${snippetId}`,
      );
    });
  });

  describe('addParticipant', () => {
    it('should add participant if not already in session', async () => {
      const session = {
        ...mockSession,
        participants: [],
        save: jest.fn().mockResolvedValue(true),
      };
      (sessionModel.findOne as jest.Mock).mockResolvedValue(session);

      const result = await service.addParticipant(snippetId, userId);
      expect(result.participants).toContainEqual(expect.any(Types.ObjectId));
      expect(session.save).toHaveBeenCalled();
    });

    it('should not re-add participant if already present', async () => {
      (sessionModel.findOne as jest.Mock).mockResolvedValue(mockSession);

      const result = await service.addParticipant(snippetId, userId);
      expect(result.participants).toEqual(mockSession.participants);
      expect(mockSession.save).not.toHaveBeenCalled();
    });

    it('should throw if no session found', async () => {
      (sessionModel.findOne as jest.Mock).mockResolvedValue(null);
      await expect(service.addParticipant(snippetId, userId)).rejects.toThrow(
        `No active session found for snippet ${snippetId}`,
      );
    });
  });

  describe('removeParticipant', () => {
    it('should remove the user from session', async () => {
      const session = {
        ...mockSession,
        participants: [new Types.ObjectId(userId)],
        save: jest.fn().mockResolvedValue(true),
      };
      (sessionModel.findOne as jest.Mock).mockResolvedValue(session);

      const result = await service.removeParticipant(snippetId, userId);
      expect(result.participants).not.toContain(userId);
      expect(session.save).toHaveBeenCalled();
    });

    it('should throw if no session found', async () => {
      (sessionModel.findOne as jest.Mock).mockResolvedValue(null);
      await expect(
        service.removeParticipant(snippetId, userId),
      ).rejects.toThrow(`No active session found for snippet ${snippetId}`);
    });
  });
});
