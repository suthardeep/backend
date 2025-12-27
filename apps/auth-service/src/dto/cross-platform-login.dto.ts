import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CrossPlatformLoginDto {
  @ApiProperty({
    description:
      'Hash token from the source platform for cross-platform authentication',
    example: 'abc123def456ghi789jkl012mno345pqr678stu901vwx234yz567',
  })
  @IsString()
  hashToken: string;

  @ApiPropertyOptional({
    description:
      'Source platform (optional, defaults to aavak-retail if not provided)',
    example: 'aavak-retail',
    default: 'aavak-retail',
  })
  @IsOptional()
  @IsString()
  sourceApp?: string;

  @ApiPropertyOptional({
    description:
      'Target platform to login to. Defaults to aavak-invest if not provided',
    example: 'aavak-invest',
    default: 'aavak-invest',
  })
  @IsOptional()
  @IsString()
  targetApp?: string;

  @ApiPropertyOptional({
    description:
      'Target platform to login to (deprecated, use targetApp instead). Defaults to aavak-invest if not provided',
    example: 'aavak-invest',
    default: 'aavak-invest',
    deprecated: true,
  })
  @IsOptional()
  @IsString()
  targetPlatform?: string;

  @ApiPropertyOptional({
    description: 'Optional device identifier',
    example: 'device-12345',
  })
  @IsOptional()
  @IsString()
  deviceId?: string;
}
