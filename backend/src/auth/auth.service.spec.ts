import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { User } from '../users/schemas/user.schema';

// [NOTE] For bcrypt, we do not need to spy directly here because UsersService is doing that.
describe('AuthService', () => {
  let service: AuthService;
  let usersService: Partial<UsersService>;
  let jwtService: Partial<JwtService>;

  const fakeUser: User & { _id: string } = {
    _id: 'user-id-123',
    username: 'testuser',
    email: 'test@example.com',
    passwordHash: 'hashed-password',
    role: 'editor',
  };

  beforeEach(async () => {
    // mock object for UsersService
    usersService = {
      validateUser: jest.fn(),
      findByUsername: jest.fn(),
      create: jest.fn(),
    };

    // mock for JwtService
    jwtService = {
      sign: jest.fn().mockReturnValue('fake-jwt-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('validateUser', () => {
    it('should return true when user is validated', async () => {
      // Simulate that the userService.validateUser returns a user object
      (usersService.validateUser as jest.Mock).mockResolvedValue(fakeUser);
      const result = await service.validateUser('testuser', 'password123');
      expect(result).toBe(true);
      expect(usersService.validateUser).toHaveBeenCalledWith(
        'testuser',
        'password123',
      );
    });

    it('should return false when user validation fails', async () => {
      (usersService.validateUser as jest.Mock).mockResolvedValue(null);
      const result = await service.validateUser('testuser', 'wrongpassword');
      expect(result).toBe(false);
    });
  });

  describe('login', () => {
    it('should throw an error if user not found', async () => {
      (usersService.findByUsername as jest.Mock).mockResolvedValue(null);
      await expect(service.login('nonexistent')).rejects.toThrow(Error);
      expect(usersService.findByUsername).toHaveBeenCalledWith('nonexistent');
    });

    it('should return a JWT token and userId on successful login', async () => {
      (usersService.findByUsername as jest.Mock).mockResolvedValue(fakeUser);

      const result = await service.login('testuser');
      expect(result).toEqual({
        userId: fakeUser._id,
        access_token: 'fake-jwt-token',
      });
      // Check that JwtService.sign is called with proper payload
      expect(jwtService.sign).toHaveBeenCalledWith(
        {
          username: fakeUser.username,
          userId: fakeUser._id,
          role: fakeUser.role,
        },
        { secret: process.env.JWT_SECRET },
      );
    });
  });

  describe('signup', () => {
    it('should create a new user via UsersService.create', async () => {
      (usersService.create as jest.Mock).mockResolvedValue(fakeUser);
      const result = await service.signup(
        'newuser',
        'new@example.com',
        'newpassword',
      );
      expect(result).toEqual(fakeUser);
      expect(usersService.create).toHaveBeenCalledWith(
        'newuser',
        'new@example.com',
        'newpassword',
      );
    });
  });
});
