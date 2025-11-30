import { Request } from 'express';
import { LocalJwtPayload } from '../strategies/jwt.strategy';
import { SsoJwtPayload } from '../strategies/sso-jwt.strategy';

export { LocalJwtPayload, SsoJwtPayload };

export interface AuthenticatedRequest extends Request {
  user: LocalJwtPayload;
}

export interface SsoAuthenticatedRequest extends Request {
  user: SsoJwtPayload;
}
