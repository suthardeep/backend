import { Request } from 'express';
import { SsoJwtPayload } from '../strategies/jwt.strategy';

export { SsoJwtPayload };

export interface AuthenticatedRequest extends Request {
  user: SsoJwtPayload;
}
