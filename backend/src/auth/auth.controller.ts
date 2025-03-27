/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Controller, Post, Body, UnauthorizedException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AuthService } from './auth.service';

class LoginDto {
  username: string;
  password: string;
}

class SignupDto {
  username: string;
  email: string;
  password: string;
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('signup')
  @ApiOperation({ summary: 'User signup' })
  @ApiResponse({ status: 201, description: 'User registered successfully.' })
  async signup(@Body() signupDto: SignupDto) {
    const user = await this.authService.signup(
      signupDto.username,
      signupDto.email,
      signupDto.password,
    );
    return { message: 'User registered successfully', user: user.email };
  }

  @Post('login')
  @ApiOperation({ summary: 'User login' })
  @ApiResponse({
    status: 200,
    description: 'User logged in successfully, returns JWT token.',
  })
  async login(@Body() loginDto: LoginDto) {
    const user = await this.authService.validateUser(
      loginDto.username,
      loginDto.password,
    );
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // console.log('login user validated', user);

    return this.authService.login(user);
  }
}
