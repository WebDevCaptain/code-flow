import {
  Injectable,
  UnauthorizedException,
  CanActivate,
  ExecutionContext,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Socket } from 'socket.io';

export interface JwtPayload {
  userId: string;
  username: string;
  role: string;
}

@Injectable()
export class WsJwtGuard implements CanActivate {
  constructor(private jwtService: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const client = context.switchToWs().getClient<Socket>();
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
      const payload = this.jwtService.verify<JwtPayload>(token as string, {
        secret: process.env.JWT_SECRET,
      });

      // Attach the decoded payload to the client for further use.
      client.user = payload;

      return true;
    } catch (err) {
      console.log(err);
      throw new UnauthorizedException('Invalid token');
    }
  }
}
