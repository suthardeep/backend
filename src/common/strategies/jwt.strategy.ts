import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

export interface LocalJwtPayload {
  sub: string;
  email: string;
  role: string;
  type: 'admin' | 'warehouse' | 'vendor-staff';
  iat: number;
  exp: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private readonly logger = new Logger(JwtStrategy.name);

  constructor(private configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey:
        configService.get<string>('jwt.secret') || 'aavak-secret-key',
      algorithms: ['HS256'],
    });
  }

  validate(payload: LocalJwtPayload): LocalJwtPayload {
    try {
      this.logger.log(
        `🔍 Local JWT Validation for: ${payload.sub} (${payload.type})`,
      );

      // Validate required fields
      if (!payload.sub || !payload.type) {
        this.logger.error(
          '❌ Local JWT Validation failed: missing required fields',
        );
        throw new UnauthorizedException(
          'Invalid token: missing required fields',
        );
      }

      // Validate token type
      if (!['admin', 'warehouse', 'vendor-staff'].includes(payload.type)) {
        this.logger.error('❌ Local JWT Validation failed: invalid token type');
        throw new UnauthorizedException(
          'Invalid token: unsupported token type',
        );
      }

      // Validate expiration
      const currentTime = Math.floor(Date.now() / 1000);
      if (payload.exp < currentTime) {
        this.logger.error('❌ Local JWT Validation failed: token expired');
        throw new UnauthorizedException('Token expired');
      }

      this.logger.log(
        `✅ Local token validated successfully for user: ${payload.sub}`,
      );
      return payload;
    } catch (error) {
      this.logger.error('Local token validation failed:', error);
      throw new UnauthorizedException('Invalid token');
    }
  }
}
