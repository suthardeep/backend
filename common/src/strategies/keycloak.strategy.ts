import { Injectable, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import * as jwksRsa from 'jwks-rsa';
import axios from 'axios';
import { JwtPayload } from '../types/jwt.types';

@Injectable()
export class KeycloakStrategy extends PassportStrategy(Strategy, 'keycloak') {
  private readonly logger = new Logger(KeycloakStrategy.name);

  constructor(configService: ConfigService) {
    const jwksUri =
      configService.get<string>('KEYCLOAK_JWKS_URL') ??
      'http://localhost:3001/api/v1/auth/jwks';

    const customFetcher = async (url: string) => {
      try {
        const response = await axios.get(url);
        
        // Handle custom wrapped format: { statusCode, data: { keys: [...] }, message }
        if (response.data.data && response.data.data.keys) {
          return response.data.data; // Return { keys: [...] }
        }
        
        // Standard JWKS format: { keys: [...] }
        return response.data;
      } catch (error) {
        throw error;
      }
    };

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      algorithms: ['RS256'],
      issuer: 'http://localhost:8080/realms/aavak',
      audience: 'aavak-retail',
      secretOrKeyProvider: jwksRsa.passportJwtSecret({
        cache: true,
        rateLimit: true,
        jwksRequestsPerMinute: 5,
        jwksUri,
        fetcher: customFetcher,
      }),
    });

    this.logger.log(`✓ Keycloak Strategy initialized with JWKS: ${jwksUri}`);
  }

  validate(payload: JwtPayload) {
    this.logger.log(
      `✓ Keycloak JWT validated for user: ${payload.sub} (${payload.email ?? 'no-email'})`,
    );

    return {
      ...payload,
      auth_source: 'sso',
    };
  }
}
