import { ApiProperty } from '@nestjs/swagger';

export class CustomerProfileResponseDto {
  @ApiProperty({
    example: 1,
    description: 'Customer profile ID',
    nullable: true,
  })
  id: string | null;

  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'Aavak user ID from SSO',
  })
  aavakUserId: string;

  @ApiProperty({
    example: '+919999999999',
    description: 'User phone number',
    nullable: true,
  })
  phone: string | null;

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
    example: ['aavak-retail'],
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
    example: false,
    description: 'Whether this is a new profile (not completed yet)',
  })
  isNewProfile: boolean;

  @ApiProperty({
    example: true,
    description:
      'Whether user has complete customer profile (fullName + phoneVerified)',
  })
  isCustomer: boolean;

  @ApiProperty({
    example: '2024-01-01T00:00:00.000Z',
    description: 'Profile creation timestamp',
  })
  createdAt: Date | string;

  @ApiProperty({
    example: '2024-01-01T00:00:00.000Z',
    description: 'Profile last update timestamp',
  })
  updatedAt: Date | string;
}
