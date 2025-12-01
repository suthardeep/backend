import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { JwtPayload } from '../types';

@Injectable()
export class WarehouseStaffGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user: JwtPayload }>();
    const user = request.user;

    if (!user || user.type !== 'warehouse-staff') {
      throw new ForbiddenException(
        'Access denied. Warehouse Staff privileges required.',
      );
    }

    return true;
  }
}
