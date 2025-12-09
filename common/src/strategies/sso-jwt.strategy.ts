import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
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
export class SsoJwtStrategy extends PassportStrategy(Strategy, 'sso-jwt') {
  private readonly logger = new Logger(SsoJwtStrategy.name);
  private jwksUri: string;
  private jwksClientInstance: jwksClient.JwksClient;

  constructor(private configService: ConfigService) {
    const ssoBaseUrl = configService.get<string>('sso.baseUrl')!;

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

    this.jwksUri = `${ssoBaseUrl}/auth/jwks`; // Use aavak-sso proxy

    this.jwksClientInstance = jwksClient({
      jwksUri: this.jwksUri,
      cache: true,
      cacheMaxAge: 600000,
      rateLimit: true,
      jwksRequestsPerMinute: 10,
    });
  }

  private async getSigningKey(
    token: string,
    done: (error: any, key?: string) => void,
  ) {
    try {
      const decoded = jwt.decode(token, { complete: true });
      if (!decoded || !decoded.header || !decoded.header.kid) {
        return done(new Error('Invalid token: missing kid in header'));
      }

      // Custom JWKS fetching to handle wrapped response
      try {
        const response = await fetch(this.jwksUri);
        const jwksResponse = (await response.json()) as {
          data?: { keys?: any[] };
          keys?: any[];
        };

        // Extract keys from wrapped SSO response
        let keys: any[];
        if (jwksResponse.data?.keys) {
          keys = jwksResponse.data.keys;
        } else if (jwksResponse.keys) {
          keys = jwksResponse.keys;
        } else {
          throw new Error('Invalid JWKS response format');
        }

        // Find the key with matching kid
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
        const jwk = keys.find((key: any) => key.kid === decoded.header.kid);
        if (!jwk) {
          return done(new Error(`No key found for kid: ${decoded.header.kid}`));
        }

        // Convert JWK to PEM format for RSA verification
        const rsaPublicKey = this.jwkToPem(jwk);
        done(null, rsaPublicKey);
      } catch (fetchError) {
        this.logger.error('Failed to fetch or parse JWKS:', fetchError);
        return done(fetchError);
      }
    } catch (error) {
      this.logger.error('Error decoding token:', error);
      done(error);
    }
  }

  private jwkToPem(jwk: any): string {
    // Simple JWK to PEM conversion for RSA keys
    // This is a basic implementation - in production you might want to use a library
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    if (jwk.kty !== 'RSA') {
      throw new Error('Only RSA keys are supported');
    }

    // For now, we'll use the x5c certificate chain if available
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    if (jwk.x5c && jwk.x5c[0]) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      const cert = jwk.x5c[0] as string;
      return `-----BEGIN CERTIFICATE-----\n${cert.match(/.{1,64}/g)?.join('\n')}\n-----END CERTIFICATE-----`;
    }

    throw new Error(
      'JWK to PEM conversion not implemented for this key format',
    );
  }

  validate(payload: SsoJwtPayload): SsoJwtPayload {
    try {
      // this.logger.log(
      //   `🔍 SSO JWT Validation started for payload: ${JSON.stringify({
      //     sub: payload.sub,
      //     iss: payload.iss,
      //     exp: payload.exp,
      //     preferred_username: payload.preferred_username,
      //   })}`,
      // );

      // Validate required fields
      if (!payload.sub) {
        this.logger.error('❌ SSO JWT Validation failed: missing subject');
        throw new UnauthorizedException('Invalid token: missing subject');
      }

      // Validate expiration (JWKS client should handle signature validation)
      const currentTime = Math.floor(Date.now() / 1000);
      // this.logger.log(
      //   `🔍 Expiration check - Current: ${currentTime}, Token exp: ${payload.exp}`,
      // );
      if (payload.exp < currentTime) {
        this.logger.error('❌ SSO JWT Validation failed: token expired');
        throw new UnauthorizedException('Token expired');
      }

      this.logger.log(
        ` SSO token validated successfully for user: ${payload.sub}`,
      );
      return payload;
    } catch (error) {
      this.logger.error('SSO token validation failed:', error);
      throw new UnauthorizedException('Invalid token');
    }
  }
}
