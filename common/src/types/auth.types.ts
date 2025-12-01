import { Request } from 'express';
import { LocalJwtPayload } from '../strategies/jwt.strategy';
import { SsoJwtPayload } from '../strategies/sso-jwt.strategy';

export { LocalJwtPayload, SsoJwtPayload };

export interface AuthenticatedRequest extends Request {
  user: LocalJwtPayload;
}

export interface SsoAuthenticatedRequest extends Request {
  user: SsoJwtPayload;
}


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