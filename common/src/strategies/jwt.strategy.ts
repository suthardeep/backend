import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { JwtPayload } from '../types/jwt.types';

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

  validate(payload: JwtPayload): JwtPayload {
    try {
      this.logger.log(
        `JWT Validation for: ${payload.sub} (${payload.type})`,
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
      const validTypes = [
        'admin', 'warehouse', 'vendor', 'customer'
      ];

      if (!validTypes.includes(payload.type)) {
        this.logger.error(' JWT Validation failed: invalid token type');
        throw new UnauthorizedException(
          'Invalid token: unsupported token type',
        );
      }

      // Validate expiration
      const currentTime = Math.floor(Date.now() / 1000);
      if (payload.exp < currentTime) {
        this.logger.error('JWT Validation failed: token expired');
        throw new UnauthorizedException('Token expired');
      }

      this.logger.log(
        `token validated successfully for user: ${payload.sub}`,
      );
      return payload;
    } catch (error) {
      this.logger.error('token validation failed:', error);
      throw new UnauthorizedException('Invalid token');
    }
  }
}
