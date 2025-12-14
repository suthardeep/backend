import { ApiProperty } from '@nestjs/swagger';

class PlatformDto {
  @ApiProperty({
    example: 'aavak-retail',
    description: 'Platform name',
  })
  platform: string;

  @ApiProperty({
    example: 'user',
    description: 'User role on the platform',
  })
  role: string;
}

class CrossPlatformUserDto {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'User ID',
  })
  id: string;

  @ApiProperty({
    example: '+919999999999',
    description: 'User phone number',
  })
  phone: string;

  @ApiProperty({
    example: [
      { platform: 'aavak-retail', role: 'user' },
      { platform: 'aavak-invest', role: 'user' },
    ],
    description: 'Platforms the user has access to',
    type: [PlatformDto],
  })
  platforms: PlatformDto[];
}

export class CrossPlatformLoginResponseDto {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: 'JWT Access token valid for 1 hour',
  })
  access_token: string;

  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: 'Refresh token valid for 7 days',
  })
  refresh_token: string;

  @ApiProperty({
    example: 'Bearer',
    description: 'Token type',
  })
  token_type: string;

  @ApiProperty({
    example: 3600,
    description: 'Token expiration time in seconds',
  })
  expires_in: number;

  @ApiProperty({
    type: CrossPlatformUserDto,
    description: 'User information',
  })
  user: CrossPlatformUserDto;

  @ApiProperty({
    example: 'Cross-platform login successful',
    description: 'Success message',
  })
  message: string;
}
