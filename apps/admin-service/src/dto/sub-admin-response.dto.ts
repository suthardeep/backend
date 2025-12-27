import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ModulePermissionResponseDto } from './role-response.dto';

export class SubAdminRoleDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ type: [ModulePermissionResponseDto] })
  permissions: ModulePermissionResponseDto[];
}

export class SubAdminListItemDto {
  @ApiProperty({
    description: 'Sub-admin ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id: string;

  @ApiProperty({
    description: 'First name',
    example: 'John',
  })
  firstName: string;

  @ApiProperty({
    description: 'Last name',
    example: 'Doe',
  })
  lastName: string;

  @ApiProperty({
    description: 'Email address',
    example: 'john.doe@company.com',
  })
  email: string;

  @ApiPropertyOptional({
    description: 'Array of custom role names',
    example: ['Finance Manager', 'HR Manager'],
    type: [String],
  })
  customRoleNames?: string[];

  @ApiPropertyOptional({
    description: 'Profile image URL',
    example: 'https://s3.amazonaws.com/bucket/profile-images/user-123.jpg',
  })
  profileImageUrl?: string;

  @ApiProperty({
    description: 'Active status',
    example: true,
  })
  isActive: boolean;

  @ApiProperty({
    description: 'Allow access to sensitive information',
    example: false,
  })
  allowSensitiveInfo: boolean;

  @ApiProperty({
    description: 'Creation timestamp',
    example: '2025-12-11T12:00:00Z',
  })
  createdAt: Date;
}

export class SubAdminDetailDto {
  @ApiProperty({
    description: 'Sub-admin ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id: string;

  @ApiProperty({
    description: 'First name',
    example: 'John',
  })
  firstName: string;

  @ApiProperty({
    description: 'Last name',
    example: 'Doe',
  })
  lastName: string;

  @ApiProperty({
    description: 'Email address',
    example: 'john.doe@company.com',
  })
  email: string;

  @ApiPropertyOptional({
    description: 'Array of custom roles with permissions',
    type: [SubAdminRoleDto],
  })
  customRoles?: SubAdminRoleDto[];

  @ApiPropertyOptional({
    description: 'Profile image URL',
    example: 'https://s3.amazonaws.com/bucket/profile-images/user-123.jpg',
  })
  profileImageUrl?: string | null;

  @ApiProperty({
    description: 'Active status',
    example: true,
  })
  isActive: boolean;

  @ApiProperty({
    description: 'Allow access to sensitive information',
    example: false,
  })
  allowSensitiveInfo: boolean;

  @ApiProperty({
    description: 'Creation timestamp',
    example: '2025-12-11T12:00:00Z',
  })
  createdAt: Date;
}
