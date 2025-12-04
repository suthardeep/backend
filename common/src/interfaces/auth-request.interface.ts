// common/src/interfaces/auth-request.interface.ts
import { Request } from 'express';

export interface AuthenticatedUser {
  sub?: string;
  id?: string;
  type?: 'admin' | 'vendor' | 'customer';
  email?: string;
  [key: string]: unknown;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}