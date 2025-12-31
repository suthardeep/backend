import { ApiProperty } from '@nestjs/swagger';

export class AuthProfileResponseDto {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'Aavak user ID from SSO',
  })
  aavakUserId: string;

  @ApiProperty({
    example: '+919999999999',
    description: 'User phone number',
  })
  phone: string;

  @ApiProperty({
    example: 'user@example.com',
    description: 'User email address',
    nullable: true,
  })
  email: string | null;

  @ApiProperty({
    example: 'John Doe',
    description: 'User full name',
    nullable: true,
  })
  fullName: string | null;

  @ApiProperty({
    example: ['aavak-retail', 'aavak-invest'],
    description: 'Platforms the user has access to',
    type: [String],
  })
  platforms: string[];

  @ApiProperty({
    example: true,
    description: 'Phone verification status',
  })
  phoneVerified: boolean;

  @ApiProperty({
    example: false,
    description: 'Email verification status',
  })
  emailVerified: boolean;

  @ApiProperty({
    example: true,
    description: 'Whether the user account is active',
  })
  isActive: boolean;

  @ApiProperty({
    example: 'device-12345',
    description: 'Device ID',
    nullable: true,
  })
  deviceId: string | null;

  @ApiProperty({
    example: 'fcm-token-xyz',
    description: 'FCM token for push notifications',
    nullable: true,
  })
  fcmToken: string | null;

  @ApiProperty({
    example: 'abc123def456ghi789jkl012mno345pqr678stu901vwx234yz567',
    description: 'Hash token for cross-platform authentication',
    nullable: true,
  })
  hashToken: string | null;

  @ApiProperty({
    example: '2024-01-01T00:00:00.000Z',
    description: 'User creation timestamp',
  })
  createdAt: Date | string;

  @ApiProperty({
    example: '2024-01-01T00:00:00.000Z',
    description: 'User last update timestamp',
  })
  updatedAt: Date | string;

  @ApiProperty({
    example: 'AAVAK3F7A9B2E',
    description: "User's unique referral code",
    nullable: true,
  })
  referralCode: string | null;

  @ApiProperty({
    example: 'AAVAK1A2B3C4D',
    description: 'Referral code used during signup',
    nullable: true,
  })
  referredByCode: string | null;

  @ApiProperty({
    example: 5,
    description: 'Total number of successful referrals',
  })
  referralCount: number;
}
