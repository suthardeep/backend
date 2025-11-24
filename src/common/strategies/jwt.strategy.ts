import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import * as jwt from 'jsonwebtoken';
import * as jwksClient from 'jwks-rsa';

export interface SsoJwtPayload {
  sub: string;
  preferred_username: string;
  phone?: string;
  email?: string;
  realm_access?: {
    roles: string[];
  };
  resource_access?: {
    [clientId: string]: {
      roles: string[];
    };
  };
  iss: string;
  aud: string;
  exp: number;
  iat: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private readonly logger = new Logger(JwtStrategy.name);
  private readonly keycloakBaseUrl: string;
  private readonly realmName: string;
  private jwksUri: string;
  private jwksClientInstance: jwksClient.JwksClient;

  constructor() {
    const ssoBaseUrl = process.env.SSO_BASE_URL || 'http://localhost:3001';
    const keycloakBaseUrl =
      process.env.KEYCLOAK_BASE_URL || 'http://localhost:8080';
    const realmName = process.env.KEYCLOAK_REALM || 'aavak';

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKeyProvider: (
        request: unknown,
        rawJwtToken: string,
        done: (error: Error | null, key?: string) => void,
      ) => {
        this.getSigningKey(rawJwtToken, done);
      },
      algorithms: ['RS256'],
    });

    this.keycloakBaseUrl = keycloakBaseUrl;
    this.realmName = realmName;
    this.jwksUri = `${ssoBaseUrl}/auth/jwks`; // Use aavak-sso proxy

    this.jwksClientInstance = jwksClient({
      jwksUri: this.jwksUri,
      cache: true,
      cacheMaxAge: 600000, // 10 minutes
      rateLimit: true,
      jwksRequestsPerMinute: 10,
    });
  }

  private getSigningKey(
    token: string,
    done: (error: any, key?: string) => void,
  ) {
    try {
      const decoded = jwt.decode(token, { complete: true });
      if (!decoded || !decoded.header || !decoded.header.kid) {
        return done(new Error('Invalid token: missing kid in header'));
      }

      this.jwksClientInstance.getSigningKey(decoded.header.kid, (err, key) => {
        if (err) {
          this.logger.error('Failed to get signing key:', err);
          return done(err);
        }

        if (!key) {
          return done(new Error('No key found'));
        }

        const signingKey = key.getPublicKey();
        done(null, signingKey);
      });
    } catch (error) {
      this.logger.error('Error decoding token:', error);
      done(error);
    }
  }

  validate(payload: SsoJwtPayload): SsoJwtPayload {
    try {
      this.logger.log(
        `🔍 JWT Validation started for payload: ${JSON.stringify({
          sub: payload.sub,
          iss: payload.iss,
          exp: payload.exp,
          preferred_username: payload.preferred_username,
        })}`,
      );

      // Validate required fields
      if (!payload.sub) {
        this.logger.error('❌ JWT Validation failed: missing subject');
        throw new UnauthorizedException('Invalid token: missing subject');
      }

      // Validate issuer
      const expectedIssuer = `${this.keycloakBaseUrl}/realms/${this.realmName}`;
      this.logger.log(
        `🔍 Issuer check - Expected: ${expectedIssuer}, Actual: ${payload.iss}`,
      );
      if (payload.iss !== expectedIssuer) {
        this.logger.error(
          `❌ JWT Validation failed: incorrect issuer. Expected: ${expectedIssuer}, Got: ${payload.iss}`,
        );
        throw new UnauthorizedException('Invalid token: incorrect issuer');
      }

      // Validate expiration
      const currentTime = Math.floor(Date.now() / 1000);
      this.logger.log(
        `🔍 Expiration check - Current: ${currentTime}, Token exp: ${payload.exp}`,
      );
      if (payload.exp < currentTime) {
        this.logger.error('❌ JWT Validation failed: token expired');
        throw new UnauthorizedException('Token expired');
      }

      this.logger.log(
        `✅ Token validated successfully for user: ${payload.sub}`,
      );
      return payload;
    } catch (error) {
      this.logger.error('Token validation failed:', error);
      throw new UnauthorizedException('Invalid token');
    }
  }
}
