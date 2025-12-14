import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { JwtPayload } from '../types/jwt.types';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  private readonly logger = new Logger(JwtStrategy.name);

  constructor(private configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET') || 'fallback-secret-key',
      algorithms: ['HS256'],
    });
  }

  validate(payload: JwtPayload): JwtPayload {
    // Passport automatically validates expiration when ignoreExpiration: false
    // and validates signature using secretOrKey

    this.logger.log(
      `✓ Local JWT validated for user: ${payload.sub} (${payload.type})`,
    );

    // Validate required fields for local auth
    if (!payload.sub || !payload.type || !payload.auth_source) {
      this.logger.error('Local JWT validation failed: missing required fields');
      throw new UnauthorizedException(
        'Invalid token: missing required fields',
      );
    }

    // Validate token type
    const validTypes = ['admin', 'warehouse', 'vendor', 'customer'];
    if (!validTypes.includes(payload.type)) {
      this.logger.error('Local JWT validation failed: invalid token type');
      throw new UnauthorizedException('Invalid token: unsupported token type');
    }

    // Ensure it's marked as local auth
    if (payload.auth_source !== 'local') {
      this.logger.error('JWT is not from local auth source');
      throw new UnauthorizedException('Invalid auth source');
    }

    return payload;
  }
}
