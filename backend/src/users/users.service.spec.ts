import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UsersService } from './users.service';
import { User, UserDocument } from './schemas/user.schema';
import * as bcrypt from 'bcryptjs';

describe('UsersService', () => {
  let service: UsersService;
  let userModel: jest.Mocked<Model<UserDocument>>;

  const fakeSavedUser = {
    _id: 'newUserId',
    username: 'testuser',
    email: 'test@example.com',
    role: 'editor',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getModelToken(User.name),
          useValue: {
            findOne: jest.fn(),
            findById: jest.fn(),
            create: jest.fn().mockResolvedValue(fakeSavedUser),
          },
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    userModel = module.get(getModelToken(User.name));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create()', () => {
    it('should throw a ConflictException if username or email already exists', async () => {
      (userModel.findOne as jest.Mock).mockReturnValueOnce({
        exec: jest.fn().mockResolvedValue({ _id: 'existingId' }),
      });
      await expect(
        service.create('testuser', 'test@example.com', 'password123'),
      ).rejects.toThrow(ConflictException);
    });

    it('should create a user if username and email do not exist', async () => {
      (userModel.findOne as jest.Mock).mockReturnValueOnce({
        exec: jest.fn().mockResolvedValue(null),
      });

      (jest.spyOn(bcrypt, 'hash') as jest.Mock).mockResolvedValue(
        'hashed-password',
      );

      const result = await service.create(
        'testuser',
        'test@example.com',
        'password123',
      );

      expect(bcrypt.hash).toHaveBeenCalledWith('password123', 10);
      expect(result).toEqual(fakeSavedUser);
    });
  });

  describe('findByUsername()', () => {
    it('should return a user document if found', async () => {
      const fakeUser = {
        _id: 'userId',
        username: 'testuser',
        email: 'test@example.com',
      };

      (userModel.findOne as jest.Mock).mockReturnValueOnce({
        exec: jest.fn().mockResolvedValue(fakeUser),
      });

      const result = await service.findByUsername('testuser');
      expect(result).toEqual(fakeUser);
    });

    it('should return null if no user is found', async () => {
      (userModel.findOne as jest.Mock).mockReturnValueOnce({
        exec: jest.fn().mockResolvedValue(null),
      });
      const result = await service.findByUsername('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('findById()', () => {
    it('should return a user document if found', async () => {
      const fakeUser = { _id: 'userId', username: 'testuser' };
      (userModel.findById as jest.Mock).mockReturnValueOnce({
        exec: jest.fn().mockResolvedValue(fakeUser),
      });
      const result = await service.findById('userId');
      expect(result).toEqual(fakeUser);
    });

    it('should return null if no user is found', async () => {
      (userModel.findById as jest.Mock).mockReturnValueOnce({
        exec: jest.fn().mockResolvedValue(null),
      });
      const result = await service.findById('nonexistentId');
      expect(result).toBeNull();
    });
  });

  describe('validateUser()', () => {
    it('should return the user document if username and password match', async () => {
      const fakeUser = {
        _id: 'userId',
        username: 'testuser',
        passwordHash: 'hashed-password',
      };
      (userModel.findOne as jest.Mock).mockReturnValueOnce({
        exec: jest.fn().mockResolvedValue(fakeUser),
      });
      (jest.spyOn(bcrypt, 'compare') as jest.Mock).mockResolvedValue(true);

      const result = await service.validateUser('testuser', 'password123');
      expect(result).toEqual(fakeUser);
      expect(bcrypt.compare).toHaveBeenCalledWith(
        'password123',
        'hashed-password',
      );
    });

    it('should return null if the password does not match', async () => {
      const fakeUser = {
        _id: 'userId',
        username: 'testuser',
        passwordHash: 'hashed-password',
      };
      (userModel.findOne as jest.Mock).mockReturnValueOnce({
        exec: jest.fn().mockResolvedValue(fakeUser),
      });
      (jest.spyOn(bcrypt, 'compare') as jest.Mock).mockResolvedValue(false);

      const result = await service.validateUser('testuser', 'wrongpassword');
      expect(result).toBeNull();
    });

    it('should return null if the user is not found', async () => {
      (userModel.findOne as jest.Mock).mockReturnValueOnce({
        exec: jest.fn().mockResolvedValue(null),
      });
      const result = await service.validateUser('nonexistent', 'password123');
      expect(result).toBeNull();
    });
  });
});
