import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: Partial<AuthService>;

  const fakeTokenResponse = {
    userId: 'user-id-123',
    access_token: 'fake-jwt-token',
  };
  const fakeUser = {
    _id: 'user-id-123',
    username: 'testuser',
    email: 'test@example.com',
    role: 'editor',
  };

  beforeEach(async () => {
    authService = {
      signup: jest.fn().mockResolvedValue(fakeUser),
      validateUser: jest.fn(),
      login: jest.fn().mockResolvedValue(fakeTokenResponse),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  describe('signup', () => {
    it('should return a success message with user email on signup', async () => {
      const signupDto = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
      };
      const result = await controller.signup(signupDto);
      expect(result).toEqual({
        message: 'User registered successfully',
        user: fakeUser.email,
      });
      expect(authService.signup).toHaveBeenCalledWith(
        'testuser',
        'test@example.com',
        'password123',
      );
    });
  });

  describe('login', () => {
    it('should throw UnauthorizedException on invalid credentials', async () => {
      (authService.validateUser as jest.Mock).mockResolvedValue(false);
      const loginDto = { username: 'testuser', password: 'wrongpassword' };
      await expect(controller.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(authService.validateUser).toHaveBeenCalledWith(
        'testuser',
        'wrongpassword',
      );
    });

    it('should return JWT token on successful login', async () => {
      (authService.validateUser as jest.Mock).mockResolvedValue(true);
      const loginDto = { username: 'testuser', password: 'password123' };
      const result = await controller.login(loginDto);
      expect(result).toEqual(fakeTokenResponse);
      expect(authService.validateUser).toHaveBeenCalledWith(
        'testuser',
        'password123',
      );
      expect(authService.login).toHaveBeenCalledWith('testuser');
    });
  });
});
