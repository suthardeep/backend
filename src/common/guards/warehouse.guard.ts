import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { JwtPayload } from '../auth/jwt.service';

@Injectable()
export class WarehouseGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user: JwtPayload }>();
    const user = request.user;

    if (!user || user.type !== 'warehouse') {
      throw new ForbiddenException(
        'Access denied. Warehouse user privileges required.',
      );
    }

    return true;
  }
}
