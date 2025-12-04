import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';
import { SsoJwtAuthGuard } from './sso-jwt-auth.guard';
import { AdminGuard } from './admin.guard';

@Injectable()
export class FlexibleAuthGuard implements CanActivate {
  constructor(
    private jwtAuthGuard: JwtAuthGuard,
    private ssoJwtAuthGuard: SsoJwtAuthGuard,
    private adminGuard: AdminGuard,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    try {
      // Try Admin authentication (local JWT) first
      const jwtResult = await this.jwtAuthGuard.canActivate(context);
      if (jwtResult) {
        // If JWT auth passes, check if user has admin privileges
        const adminResult = await this.adminGuard.canActivate(context);
        if (adminResult) {
          return true;
        }
      }
    } catch (error) {
      // If admin auth fails, try vendor SSO auth
    }

    try {
      // Try Vendor SSO authentication
      const ssoResult = await this.ssoJwtAuthGuard.canActivate(context);
      if (ssoResult) {
        return true;
      }
    } catch (error) {
      // If both fail, throw unauthorized
    }

    throw new UnauthorizedException(
      'Access denied. Admin or vendor authentication required.'
    );
  }
}