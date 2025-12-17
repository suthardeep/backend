import { Injectable, ExecutionContext, Logger, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard(['jwt', 'keycloak']) {
  private readonly logger = new Logger(JwtAuthGuard.name);

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Try JWT strategy first (for local auth), then Keycloak (for SSO)
    // This ensures vendor/admin custom JWTs are validated by JWT strategy
    try {
      const result = await super.canActivate(context);
      return result as boolean;
    } catch (error) {
      this.logger.error('All auth strategies failed:', error.message);
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  handleRequest(err: any, user: any, info: any, context: ExecutionContext) {
    // If error from strategy, let it bubble up to try next strategy
    // Only throw if no strategies succeeded
    if (err || !user) {
      if (info) {
        this.logger.debug(`Auth attempt failed: ${info.message || info}`);
      }
      throw err || new UnauthorizedException('Authentication failed');
    }
    return user;
  }
}
