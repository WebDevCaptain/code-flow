/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { WsAdapter } from '@nestjs/platform-ws';
import { INestApplication } from '@nestjs/common';
import { Server } from 'ws';
import * as jwt from 'jsonwebtoken';
import * as url from 'url';
import { IncomingMessage } from 'http';

interface AuthenticatedIncomingMessage extends IncomingMessage {
  user?: any;
}

export class JwtWsAdapter extends WsAdapter {
  constructor(
    app: INestApplication,
    private jwtSecret: string,
  ) {
    super(app);
    console.log('jwtSecret', jwtSecret);
  }

  create(port: number, options?: any): any {
    // Create a new ws Server instance with the verifyClient option.
    const server = new Server({
      port,
      // Pass any additional options if needed.
      ...options,
      verifyClient: (info, done) => {
        // Extract the token from the query string of the URL.
        const query = url.parse(info.req.url as string, true).query;
        const token = query.token as string;
        if (!token) {
          return done(false, 401, 'Unauthorized');
        }
        // Verify the token using your JWT secret.
        jwt.verify(token, this.jwtSecret, (err, decoded) => {
          if (err) {
            return done(false, 401, 'Unauthorized');
          }
          // Optionally attach decoded user data to the request for later use.
          (info.req as AuthenticatedIncomingMessage).user = decoded;

          return done(true);
        });
      },
    });

    return server;
  }
}
