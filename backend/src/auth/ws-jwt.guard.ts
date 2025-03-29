/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { CanActivate, ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class WsJwtGuard implements CanActivate {
  constructor(private jwtService: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const client = context.switchToWs().getClient();

    console.log('client in guard', client);

    // Try to extract token from query or Authorization header
    const token =
      client.handshake?.query?.token ||
      (client.handshake?.headers?.authorization &&
        client.handshake?.headers?.authorization.split(' ')[1]);
    if (!token) {
      throw new UnauthorizedException('No token provided');
    }

    // console.log('token verification for ws', token);

    try {
      const payload = this.jwtService.verify(token, {
        secret: process.env.JWT_SECRET,
      });
      // Attach the decoded payload to the client for further use.
      console.log('payload JWT', payload);

      client.user = payload;
      return true;
    } catch (err) {
      console.log(err);
      throw new UnauthorizedException('Invalid token');
    }
  }
}
