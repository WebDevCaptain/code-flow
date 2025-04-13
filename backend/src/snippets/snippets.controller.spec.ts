import { Test, TestingModule } from '@nestjs/testing';
import { SnippetsController } from './snippets.controller';
import { SnippetsService } from './snippets.service';
import { CreateSnippetDto } from './dto/create-snippet.dto';
import { UpdateSnippetDto } from './dto/update-snippet.dto';
import { AuthenticatedRequest } from 'src/auth/authenticated-request.interface';

describe('SnippetsController', () => {
  let controller: SnippetsController;
  let service: Partial<SnippetsService>;

  const fakeUserId = 'fakeUserId';
  const fakeSnippet = {
    _id: 'snippetId',
    title: 'Test',
    content: 'print("hello")',
    language: 'python',
    ownerId: fakeUserId,
    collaborators: [],
  };

  beforeEach(async () => {
    service = {
      create: jest.fn().mockResolvedValue(fakeSnippet),
      findAll: jest
        .fn()
        .mockResolvedValue({ snippets: [fakeSnippet], totalCount: 1 }),
      findOne: jest.fn().mockResolvedValue(fakeSnippet),
      update: jest.fn().mockResolvedValue({ ...fakeSnippet, title: 'Updated' }),
      delete: jest.fn().mockResolvedValue(fakeSnippet),
      execute: jest.fn().mockResolvedValue({
        result: 'Executed',
        status: 'success',
        executionTime: 100,
      }),
      addCollaborator: jest.fn().mockResolvedValue(fakeSnippet),
      removeCollaborator: jest.fn().mockResolvedValue(fakeSnippet),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [SnippetsController],
      providers: [
        {
          provide: SnippetsService,
          useValue: service,
        },
      ],
    }).compile();

    controller = module.get<SnippetsController>(SnippetsController);
  });

  describe('create', () => {
    it('should call service.create with proper ownerId', async () => {
      const dto: CreateSnippetDto = {
        title: 'Test',
        content: 'print("hello")',
        language: 'python',
        ownerId: 'some fake id',
      };
      const req = {
        user: { userId: fakeUserId },
      };
      const result = await controller.create(req as AuthenticatedRequest, dto);
      expect(service.create).toHaveBeenCalledWith({
        ...dto,
        ownerId: fakeUserId,
      });
      expect(result).toEqual(fakeSnippet);
    });
  });

  describe('findAll', () => {
    it('should return snippets with totalCount', async () => {
      const req = { user: { userId: fakeUserId } };
      const result = await controller.findAll(
        req as AuthenticatedRequest,
        'Test',
        '1',
        '10',
        'false',
      );
      expect(service.findAll).toHaveBeenCalledWith(
        fakeUserId,
        'Test',
        1,
        10,
        false,
      );
      expect(result).toEqual({ snippets: [fakeSnippet], totalCount: 1 });
    });
  });

  describe('findOne', () => {
    it('should return a snippet by id', async () => {
      const req = { user: { userId: fakeUserId } };
      const result = await controller.findOne(
        'snippetId',
        req as AuthenticatedRequest,
      );
      expect(service.findOne).toHaveBeenCalledWith('snippetId', fakeUserId);
      expect(result).toEqual(fakeSnippet);
    });
  });

  describe('update', () => {
    it('should update a snippet', async () => {
      const dto: UpdateSnippetDto = {
        title: 'Updated',
        content: fakeSnippet.content,
        language: 'python',
      };
      const req = { user: { userId: fakeUserId } };
      const result = await controller.update(
        'snippetId',
        dto,
        req as AuthenticatedRequest,
      );
      expect(service.update).toHaveBeenCalledWith(
        'snippetId',
        { ...dto, ownerId: fakeUserId },
        fakeUserId,
      );
      expect(result.title).toEqual('Updated');
    });
  });

  describe('delete', () => {
    it('should delete a snippet', async () => {
      const req = { user: { userId: fakeUserId } };
      const result = await controller.delete(
        'snippetId',
        req as AuthenticatedRequest,
      );
      expect(service.delete).toHaveBeenCalledWith('snippetId', fakeUserId);
      expect(result).toEqual(fakeSnippet);
    });
  });

  describe('execute', () => {
    it('should execute a snippet', async () => {
      const req = { user: { userId: fakeUserId } };
      const result = await controller.execute(
        'snippetId',
        req as AuthenticatedRequest,
      );
      expect(service.execute).toHaveBeenCalledWith('snippetId', fakeUserId);
      expect(result).toHaveProperty('result', 'Executed');
    });
  });

  describe('addCollaborator', () => {
    it('should add a collaborator', async () => {
      const req = { user: { userId: fakeUserId } };
      const dto = { username: 'collabUser' };
      const result = await controller.addCollaborator(
        'snippetId',
        dto,
        req as AuthenticatedRequest,
      );
      expect(service.addCollaborator).toHaveBeenCalledWith(
        'snippetId',
        fakeUserId,
        'collabUser',
      );
      expect(result).toEqual(fakeSnippet);
    });
  });

  describe('removeCollaborator', () => {
    it('should remove a collaborator', async () => {
      const req = { user: { userId: fakeUserId } };
      const result = await controller.removeCollaborator(
        'snippetId',
        'collabUser',
        req as AuthenticatedRequest,
      );
      expect(service.removeCollaborator).toHaveBeenCalledWith(
        'snippetId',
        fakeUserId,
        'collabUser',
      );
      expect(result).toEqual(fakeSnippet);
    });
  });
});
