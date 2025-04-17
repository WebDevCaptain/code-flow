import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { SnippetsService } from './snippets.service';
import { Snippet, SnippetDocument } from './schemas/snippet.schema';
import {
  ExecutionResult,
  ExecutionResultDocument,
} from './schemas/execution-result.schema';
import { ExecutionService } from '../execution/execution.service';
import { UsersService } from '../users/users.service';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { Model, Types } from 'mongoose';

describe('SnippetsService', () => {
  let service: SnippetsService;
  let snippetModel: jest.Mocked<Model<SnippetDocument>>;
  let executionResultModel: jest.Mocked<Model<ExecutionResultDocument>>;
  // let executionService: ExecutionService;
  // let usersService: UsersService;

  // Fake data
  const fakeSnippetId = new Types.ObjectId().toString();
  const fakeUserId = new Types.ObjectId().toString();
  const fakeSnippet = {
    _id: fakeSnippetId,
    title: 'Test Snippet',
    content: 'print("hello world")',
    language: 'python',
    ownerId: fakeUserId,
    collaborators: [
      {
        username: 'testuser',
        _id: fakeUserId,
      },
    ],
    save: jest.fn().mockResolvedValue(true),
  };

  const fakeUser = {
    _id: fakeUserId,
    username: 'testuser',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SnippetsService,
        {
          provide: getModelToken(Snippet.name),
          useValue: {
            new: jest.fn().mockResolvedValue(fakeSnippet),
            constructor: jest.fn().mockResolvedValue(fakeSnippet),
            findById: jest.fn(),
            find: jest.fn(),
            countDocuments: jest.fn(),
            findByIdAndUpdate: jest.fn(),
            findByIdAndDelete: jest.fn(),
            create: jest.fn().mockResolvedValue(fakeSnippet),
            save: jest.fn().mockResolvedValue(fakeSnippet),
          },
        },
        {
          provide: getModelToken(ExecutionResult.name),
          useValue: {
            findOneAndUpdate: jest.fn(),
            findOneAndDelete: jest.fn(),
          },
        },
        {
          provide: ExecutionService,
          useValue: {
            executePythonCode: jest.fn().mockResolvedValue({
              result: 'success',
              status: 'success',
              executionTime: 100,
            }),
          },
        },
        {
          provide: UsersService,
          useValue: {
            findByUsername: jest.fn().mockResolvedValue(fakeUser),
            findById: jest.fn().mockResolvedValue(fakeUser),
          },
        },
      ],
    }).compile();

    service = module.get<SnippetsService>(SnippetsService);
    snippetModel = module.get(getModelToken(Snippet.name));
    executionResultModel = module.get(getModelToken(ExecutionResult.name));
    // executionService = module.get<ExecutionService>(ExecutionService);
    // usersService = module.get<UsersService>(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create()', () => {
    it('should create and return a snippet', async () => {
      const dto = {
        title: 'Test Snippet',
        content: 'print("hello world")',
        language: 'python',
        ownerId: fakeUserId,
      };
      const created = await service.create(dto);
      expect(created).toEqual(fakeSnippet);
    });
  });

  describe('findOne()', () => {
    it('should return a snippet if found and authorized', async () => {
      // Mock findById to return fakeSnippet document
      (snippetModel.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(fakeSnippet),
      } as any);

      const found = await service.findOne(fakeSnippetId, fakeUserId);
      expect(found).toBe(fakeSnippet);
    });

    it('should throw NotFoundException if not found', async () => {
      (snippetModel.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(null),
      } as any);

      await expect(service.findOne(fakeSnippetId, fakeUserId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException if unauthorized', async () => {
      // Clear collaborators
      const snippet = {
        ...fakeSnippet,
        collaborators: [],
      };

      // Setup snippet with different ownerId
      const snippetWithDiffOwner = {
        ...snippet,
        ownerId: new Types.ObjectId().toString(),
      };

      (snippetModel.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(snippetWithDiffOwner),
      } as any);

      await expect(service.findOne(fakeSnippetId, fakeUserId)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('update()', () => {
    it('should update a snippet when authorized', async () => {
      // First, findById returns our fake snippet.
      (snippetModel.findById as jest.Mock).mockReturnValue({
        exec: jest.fn().mockResolvedValue(fakeSnippet),
      } as any);

      // Then, findByIdAndUpdate returns an updated snippet.
      const updatedSnippet = { ...fakeSnippet, title: 'Updated' };
      (snippetModel.findByIdAndUpdate as jest.Mock).mockReturnValue({
        exec: jest.fn().mockResolvedValue(updatedSnippet),
      } as any);

      const dto = {
        title: 'Updated',
        content: fakeSnippet.content,
        language: fakeSnippet.language,
        ownerId: fakeUserId,
      };
      const result = await service.update(fakeSnippetId, dto, fakeUserId);
      expect(result.title).toEqual('Updated');
    });

    it('should throw ForbiddenException when unauthorized for update', async () => {
      // Clear collaborators
      const snippet = {
        ...fakeSnippet,
        collaborators: [],
      };

      const snippetWithDiffOwner = {
        ...snippet,
        ownerId: new Types.ObjectId().toString(),
      };
      (snippetModel.findById as jest.Mock).mockReturnValue({
        exec: jest.fn().mockResolvedValue(snippetWithDiffOwner),
      } as any);

      const dto = {
        title: 'Updated',
        content: snippet.content,
        language: snippet.language,
        ownerId: fakeUserId,
      };
      await expect(
        service.update(fakeSnippetId, dto, fakeUserId),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('findAll()', () => {
    it('should return snippets where user is owner', async () => {
      const snippetsArray = [fakeSnippet];
      (snippetModel.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(snippetsArray),
      });
      (snippetModel.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await service.findAll(fakeUserId, '', 1, 10);
      expect(result.snippets).toEqual(snippetsArray);
      expect(result.totalCount).toBe(1);
    });

    it('should return snippets where user is collaborator', async () => {
      (snippetModel.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([fakeSnippet]),
      });
      (snippetModel.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await service.findAll(fakeUserId, '', 1, 10, true);
      expect(result.snippets.length).toBe(1);
    });
  });

  describe('delete()', () => {
    it('should delete snippet when authorized', async () => {
      (snippetModel.findById as jest.Mock).mockReturnValue({
        exec: jest.fn().mockResolvedValue(fakeSnippet),
      });
      (snippetModel.findByIdAndDelete as jest.Mock).mockReturnValue({
        exec: jest.fn().mockResolvedValue(fakeSnippet),
      });
      (executionResultModel.findOneAndDelete as jest.Mock).mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      const result = await service.delete(fakeSnippetId, fakeUserId);
      expect(result).toEqual(fakeSnippet);
    });

    it('should throw ForbiddenException if user is not owner', async () => {
      const snippetWithDiffOwner = {
        ...fakeSnippet,
        ownerId: new Types.ObjectId().toString(),
      };
      (snippetModel.findById as jest.Mock).mockReturnValue({
        exec: jest.fn().mockResolvedValue(snippetWithDiffOwner),
      });

      await expect(service.delete(fakeSnippetId, fakeUserId)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('execute()', () => {
    it('should execute snippet when user is authorized', async () => {
      const execResult = {
        snippetId: fakeSnippetId,
        result: 'hello',
        status: 'success',
        executionTime: 100,
      };
      (snippetModel.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(fakeSnippet),
      });
      service['executionService'].executePythonCode = jest
        .fn()
        .mockResolvedValue(execResult);
      service['executionResultModel'].findOneAndUpdate = jest
        .fn()
        .mockReturnValue({
          exec: jest.fn().mockResolvedValue(execResult),
        });

      const result = await service.execute(fakeSnippetId, fakeUserId);
      expect(result).toEqual(execResult);
    });
  });

  describe('addCollaborator()', () => {
    it('should add a collaborator if authorized', async () => {
      const snippetWithNoCollabs = {
        ...fakeSnippet,
        collaborators: [],
        save: jest.fn().mockResolvedValue(true),
      };
      (snippetModel.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(snippetWithNoCollabs),
      });

      const userToAdd = {
        _id: new Types.ObjectId().toString(),
        username: 'collab',
      };

      service['usersService'].findByUsername = jest
        .fn()
        .mockResolvedValue(userToAdd);

      const result = await service.addCollaborator(
        fakeSnippetId,
        fakeUserId,
        'collab',
      );
      expect(snippetWithNoCollabs.save).toHaveBeenCalled();
      expect(result.collaborators).toBeDefined();
    });
  });

  describe('removeCollaborator()', () => {
    it('should remove a collaborator if authorized', async () => {
      const collabId = new Types.ObjectId();
      const snippetWithCollabs = {
        ...fakeSnippet,
        collaborators: [{ _id: collabId }],
        save: jest.fn().mockResolvedValue(true),
      };
      (snippetModel.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(snippetWithCollabs),
      });

      const userToRemove = { _id: collabId, username: 'collab' };
      service['usersService'].findByUsername = jest
        .fn()
        .mockResolvedValue(userToRemove);

      const result = await service.removeCollaborator(
        fakeSnippetId,
        fakeUserId,
        'collab',
      );
      expect(snippetWithCollabs.save).toHaveBeenCalled();
      expect(result.collaborators).toBeDefined();
      expect(result.collaborators.length).toBe(0);
    });

    it('should throw if trying to remove owner', async () => {
      const snippet = { ...fakeSnippet, collaborators: [], save: jest.fn() };
      (snippetModel.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(snippet),
      });

      service['usersService'].findByUsername = jest
        .fn()
        .mockResolvedValue({ _id: fakeUserId, username: 'owner' });

      await expect(
        service.removeCollaborator(fakeSnippetId, fakeUserId, 'owner'),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
