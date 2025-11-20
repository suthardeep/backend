import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { JwtPayload } from '../auth/jwt.service';

@Injectable()
export class VendorStaffGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user: JwtPayload }>();
    const user = request.user;

    if (!user || user.type !== 'vendor-staff') {
      throw new ForbiddenException(
        'Access denied. Vendor staff privileges required.',
      );
    }

    return true;
  }
}
