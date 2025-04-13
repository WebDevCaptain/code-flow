import { Request } from 'express';
import { JwtPayload } from './ws-jwt.guard';

export interface AuthenticatedRequest extends Request {
  user: JwtPayload;
}
