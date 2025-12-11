import { Request } from 'express';
import { JwtPayload } from './jwt.types';

export { JwtPayload };

export interface AuthenticatedRequest extends Request {
  user: JwtPayload;
}

/**
 * @deprecated Use AuthenticatedRequest instead.
 * This interface is maintained for backward compatibility only and will be removed in v3.0.
 *
 * The new unified JWT system uses a single AuthenticatedRequest interface for both
 * SSO and local authentication. The `auth_source` field in JwtPayload indicates
 * whether the user authenticated via SSO or local auth.
 *
 * Migration:
 * ```typescript
 * // OLD
 * import { SsoAuthenticatedRequest } from '@aavak/common';
 * async endpoint(@Request() req: SsoAuthenticatedRequest) { ... }
 *
 * // NEW
 * import { AuthenticatedRequest } from '@aavak/common';
 * async endpoint(@Request() req: AuthenticatedRequest) {
 *   const authSource = req.user.auth_source; // 'sso' or 'local'
 * }
 * ```
 */


export interface AuthTokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: 'Bearer';
}

export interface OtpResponse {
  success: boolean;
  message: string;
  requestId: string;
  expiresIn: number;
}

export interface VerifyOtpResponse {
  success: boolean;
  user: AuthUser;
  tokens: AuthTokenPair;
  message: string;
}

export interface AuthUser {
  sub: string;
  email: string;
  phone: string;
  name: string;
  givenName?: string;
  familyName?: string;
  preferredUsername: string;
  realm: string;
  clientId: string;
  clientHost: string;
  clientIpAddress: string;
  resourceAccess?: Record<string, { roles: string[] }>;
  roles?: string[];
  realmAccess?: { roles: string[] };
  emailVerified: boolean;
  type: 'customer' | 'vendor' | 'warehouse' | 'admin';
}

export interface AuthProfile {
  sub: string;
  email?: string;
  emailVerified: boolean;
  name?: string;
  givenName?: string;
  familyName?: string;
  preferredUsername?: string;
  locale?: string;
  updatedAt?: number;
  phone?: string;
  phoneNumberVerified?: boolean;
  picture?: string;
  website?: string;
  gender?: string;
  birthdate?: string;
  zoneinfo?: string;
  address?: {
    streetAddress?: string;
    locality?: string;
    region?: string;
    postalCode?: string;
    country?: string;
  };
  attributes?: Record<string, unknown>;
}

export interface RefreshTokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: 'Bearer';
}

export interface SendOtpApiResponse {
  statusCode: number;
  success: boolean;
  data: OtpResponse;
  message: string;
}

export interface VerifyOtpApiResponse {
  statusCode: number;
  success: boolean;
  data: VerifyOtpResponse;
  message: string;
}

export interface AuthProfileApiResponse {
  statusCode: number;
  success: boolean;
  data: AuthProfile;
  message: string;
}

export interface RefreshTokenApiResponse {
  statusCode: number;
  success: boolean;
  data: RefreshTokenResponse;
  message: string;
}