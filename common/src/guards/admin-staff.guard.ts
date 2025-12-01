import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { JwtPayload } from '../types';

@Injectable()
export class AdminStaffGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user: JwtPayload }>();
    const user = request.user;

    if (!user || user.type !== 'admin-staff') {
      throw new ForbiddenException(
        'Access denied. Admin Staff privileges required.',
      );
    }

    return true;
  }
}
