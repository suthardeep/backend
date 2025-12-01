import { ApiProperty } from '@nestjs/swagger';
import {
  AuthTokenPair,
  OtpResponse,
  VerifyOtpResponse,
  AuthUser,
  AuthProfile,
  RefreshTokenResponse,
} from '../../../../common/src/types';

export class TokenPairDto implements AuthTokenPair {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: 'JWT Access token valid for 1 hour',
  })
  accessToken: string;

  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: 'Refresh token valid for 7 days',
  })
  refreshToken: string;

  @ApiProperty({
    example: 3600,
    description: 'Token expiration time in seconds',
  })
  expiresIn: number;

  @ApiProperty({
    example: 'Bearer',
    description: 'Token type',
  })
  tokenType: 'Bearer';
}

export class OtpResponseDto implements OtpResponse {
  @ApiProperty({
    example: true,
    description: 'Operation success status',
  })
  success: boolean;

  @ApiProperty({
    example: 'OTP sent successfully to your phone number',
    description: 'Response message',
  })
  message: string;

  @ApiProperty({
    example: 'req-12345-67890',
    description: 'Request ID for tracking OTP',
  })
  requestId: string;

  @ApiProperty({
    example: 300,
    description: 'OTP expiration time in seconds',
  })
  expiresIn: number;
}

export class AuthUserDto implements AuthUser {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'User unique identifier',
  })
  sub: string;

  @ApiProperty({
    example: 'user@example.com',
    description: 'User email address',
  })
  email: string;

  @ApiProperty({
    example: '+92300123456',
    description: 'User phone number',
  })
  phone: string;

  @ApiProperty({
    example: 'Ahmed Ali',
    description: 'Full name of the user',
  })
  name: string;

  @ApiProperty({
    example: 'Ahmed',
    description: 'Given name',
    required: false,
  })
  givenName?: string;

  @ApiProperty({
    example: 'Ali',
    description: 'Family name',
    required: false,
  })
  familyName?: string;

  @ApiProperty({
    example: 'ahmed.ali',
    description: 'Preferred username',
  })
  preferredUsername: string;

  @ApiProperty({
    example: 'aavak-retail',
    description: 'Realm identifier',
  })
  realm: string;

  @ApiProperty({
    example: 'aavak-mobile-app',
    description: 'Client ID',
  })
  clientId: string;

  @ApiProperty({
    example: 'client.example.com',
    description: 'Client host',
  })
  clientHost: string;

  @ApiProperty({
    example: '192.168.1.100',
    description: 'Client IP address',
  })
  clientIpAddress: string;

  @ApiProperty({
    example: { 'aavak-api': { roles: ['customer'] } },
    description: 'Resource-specific roles',
    required: false,
  })
  resourceAccess?: Record<string, { roles: string[] }>;

  @ApiProperty({
    example: ['user'],
    description: 'User roles',
    required: false,
  })
  roles?: string[];

  @ApiProperty({
    example: { roles: ['default-roles-aavak'] },
    description: 'Realm roles',
    required: false,
  })
  realmAccess?: { roles: string[] };

  @ApiProperty({
    example: true,
    description: 'Email verification status',
  })
  emailVerified: boolean;

  @ApiProperty({
    example: 'customer',
    description: 'User type',
    enum: ['customer', 'vendor', 'warehouse', 'admin'],
  })
  type: 'customer' | 'vendor' | 'warehouse' | 'admin';
}

export class VerifyOtpResponseDto implements VerifyOtpResponse {
  @ApiProperty({
    example: true,
    description: 'Operation success status',
  })
  success: boolean;

  @ApiProperty({
    type: AuthUserDto,
    description: 'Authenticated user information',
  })
  user: AuthUser;

  @ApiProperty({
    type: TokenPairDto,
    description: 'JWT token pair',
  })
  tokens: AuthTokenPair;

  @ApiProperty({
    example: 'OTP verified successfully',
    description: 'Response message',
  })
  message: string;
}

export class AuthProfileDto implements AuthProfile {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'User unique identifier',
  })
  sub: string;

  @ApiProperty({
    example: 'user@example.com',
    description: 'Email address',
    required: false,
  })
  email?: string;

  @ApiProperty({
    example: true,
    description: 'Email verification status',
  })
  emailVerified: boolean;

  @ApiProperty({
    example: 'Ahmed Ali',
    description: 'Full name',
    required: false,
  })
  name?: string;

  @ApiProperty({
    example: 'Ahmed',
    description: 'Given name',
    required: false,
  })
  givenName?: string;

  @ApiProperty({
    example: 'Ali',
    description: 'Family name',
    required: false,
  })
  familyName?: string;

  @ApiProperty({
    example: 'ahmed.ali',
    description: 'Preferred username',
    required: false,
  })
  preferredUsername?: string;

  @ApiProperty({
    example: 'en',
    description: 'User locale',
    required: false,
  })
  locale?: string;

  @ApiProperty({
    example: 1699000000,
    description: 'Last update timestamp',
    required: false,
  })
  updatedAt?: number;

  @ApiProperty({
    example: '+92300123456',
    description: 'Phone number',
    required: false,
  })
  phone?: string;

  @ApiProperty({
    example: true,
    description: 'Phone verification status',
    required: false,
  })
  phoneNumberVerified?: boolean;

  @ApiProperty({
    example: 'https://example.com/avatar.jpg',
    description: 'Profile picture URL',
    required: false,
  })
  picture?: string;

  @ApiProperty({
    example: 'https://example.com',
    description: 'Website URL',
    required: false,
  })
  website?: string;

  @ApiProperty({
    example: 'male',
    description: 'Gender',
    required: false,
  })
  gender?: string;

  @ApiProperty({
    example: '1990-01-01',
    description: 'Birth date',
    required: false,
  })
  birthdate?: string;

  @ApiProperty({
    example: 'Asia/Karachi',
    description: 'Time zone',
    required: false,
  })
  zoneinfo?: string;

  @ApiProperty({
    example: { country: 'Pakistan' },
    description: 'Address information',
    required: false,
  })
  address?: {
    streetAddress?: string;
    locality?: string;
    region?: string;
    postalCode?: string;
    country?: string;
  };

  @ApiProperty({
    example: { customField: 'value' },
    description: 'Additional attributes',
    required: false,
  })
  attributes?: Record<string, unknown>;
}

export class RefreshTokenResponseDto implements RefreshTokenResponse {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: 'New access token',
  })
  accessToken: string;

  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: 'New refresh token',
  })
  refreshToken: string;

  @ApiProperty({
    example: 3600,
    description: 'Token expiration time in seconds',
  })
  expiresIn: number;

  @ApiProperty({
    example: 'Bearer',
    description: 'Token type',
  })
  tokenType: 'Bearer';
}
