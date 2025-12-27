import {
  IsString,
  IsNotEmpty,
  IsEmail,
  IsUUID,
  IsOptional,
  IsArray,
  MinLength,
  Matches,
  IsEnum,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { WarehouseUserRole } from '../../../../common/src/enums';

export class CreateWarehouseStaffDto {
  @ApiProperty({
    description: 'Staff email address',
    example: 'staff@warehouse.com',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: 'Password for staff account',
    example: 'SecureP@ss123',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]/,
    {
      message:
        'Password must contain uppercase, lowercase, number, and special character',
    },
  )
  password: string;

  @ApiProperty({
    description: 'Staff first name',
    example: 'John',
  })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({
    description: 'Staff last name',
    example: 'Doe',
  })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({
    description: 'Warehouse user role',
    enum: WarehouseUserRole,
    example: WarehouseUserRole.WAREHOUSE_STAFF,
  })
  @IsEnum(WarehouseUserRole)
  role: WarehouseUserRole;

  @ApiPropertyOptional({
    description: 'Warehouse ID to assign staff to',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID('4')
  @IsOptional()
  warehouseId?: string;

  @ApiPropertyOptional({
    description: 'Array of custom role IDs to assign (optional)',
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
}
