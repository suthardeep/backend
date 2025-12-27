import {
    CanActivate,
    ExecutionContext,
    Injectable,
    ForbiddenException,
} from '@nestjs/common';
import { JwtPayload } from '../types/jwt.types';

@Injectable()
export class WarehouseAdminGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
        const request = context.switchToHttp().getRequest<{ user: JwtPayload }>();
        const user = request.user;

        if (!user || user.type !== 'warehouse') {
            throw new ForbiddenException('Access denied: Warehouse users only');
        }

        // Check if user has WAREHOUSE_ADMIN role
        // The role is mapped to 'admin' in JWT for warehouse admins
        if (user.role !== 'admin') {
            throw new ForbiddenException('Access denied: Warehouse Admin only');
        }

        return true;
    }
}
