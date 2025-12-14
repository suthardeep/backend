import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtPayload } from '../types';

@Injectable()
export abstract class BaseTypeGuard implements CanActivate {
  constructor(
    protected readonly allowedTypes: Array<'admin' | 'warehouse' | 'vendor' | 'customer'>,
    protected readonly errorMessage?: string,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user: JwtPayload }>();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('User not authenticated');
    }

    if (!this.allowedTypes.includes(user.type)) {
      const message = this.errorMessage ||
        `Access denied. Required: ${this.allowedTypes.join(' or ')} privileges.`;
      throw new ForbiddenException(message);
    }

    return true;
  }
}
