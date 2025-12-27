import {
  IsString,
  IsEmail,
  IsUUID,
  IsOptional,
  IsArray,
  IsBoolean,
  MinLength,
  Matches,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateSubAdminDto {
  @ApiPropertyOptional({
    description: 'Sub-admin first name',
    example: 'John',
  })
  @IsString()
  @IsOptional()
  firstName?: string;

  @ApiPropertyOptional({
    description: 'Sub-admin last name',
    example: 'Doe',
  })
  @IsString()
  @IsOptional()
  lastName?: string;

  @ApiPropertyOptional({
    description: 'Sub-admin email address',
    example: 'john.doe@company.com',
  })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({
    description:
      'New password (must contain uppercase, lowercase, number, and special character)',
    example: 'NewSecureP@ss123',
  })
  @IsString()
  @IsOptional()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]/,
    {
      message:
        'Password must contain uppercase, lowercase, number, and special character',
    },
  )
  password?: string;

  @ApiPropertyOptional({
    description: 'Array of custom role IDs to assign',
    example: [
      '550e8400-e29b-41d4-a716-446655440000',
      '660e8400-e29b-41d4-a716-446655440001',
    ],
    type: [String],
  })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  customRoleIds?: string[];

  @ApiPropertyOptional({
    description: 'Profile image URL (S3 URL)',
    example: 'https://s3.amazonaws.com/bucket/profile-images/user-123.jpg',
  })
  @IsString()
  @IsOptional()
  profileImageUrl?: string;

  @ApiPropertyOptional({
    description: 'Whether the sub-admin account is active',
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Allow access to sensitive information',
    example: false,
  })
  @IsBoolean()
  @IsOptional()
  allowSensitiveInfo?: boolean;
}
