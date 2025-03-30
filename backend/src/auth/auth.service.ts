/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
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

  async validateUser(username: string, pass: string): Promise<any> {
    const user = await this.usersService.validateUser(username, pass);

    // console.log('validateUser', user);

    if (user) {
      // @ts-expect-error-error
      const { passwordHash: _passwordHash, username, _id, role } = user;
      const result = { username, _id, role };

      // console.log('Excluding passwordHash', result);

      return result;
    }
    return null;
  }

  async login(user: any) {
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
