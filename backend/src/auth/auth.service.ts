import { Injectable } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { User } from '../users/schemas/user.schema';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async validateUser(username: string, pass: string): Promise<boolean> {
    const user = await this.usersService.validateUser(username, pass);

    // console.log('validateUser', user);

    if (user) {
      return true;
    }
    return false;
  }

  async login(username: string) {
    const user = await this.usersService.findByUsername(username);

    if (!user) {
      throw new Error('User not found');
    }

    const payload = { username: user.username, sub: user._id, role: user.role };
    await Promise.resolve();

    // console.log(payload);

    return {
      userId: user._id,
      access_token: this.jwtService.sign(payload, {
        secret: process.env.JWT_SECRET,
      }),
    };
  }

  async signup(
    username: string,
    email: string,
    password: string,
  ): Promise<User> {
    return this.usersService.create(username, email, password);
  }
}
