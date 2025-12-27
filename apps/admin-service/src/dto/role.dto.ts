import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  ValidateNested,
  IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

/**
 * Module permission DTO for role-based access control
 * Defines permissions for a specific module
 */
export class ModulePermissionDto {
  @ApiProperty({
    description: 'Module name (e.g., dashboard, orders, customers)',
    example: 'orders',
  })
  @IsString()
  @IsNotEmpty()
  module: string;

  @ApiProperty({
    description: 'Can view/access the module',
    example: true,
  })
  @IsBoolean()
  view: boolean;

  @ApiProperty({
    description: 'Can add/create new items in the module',
    example: true,
  })
  @IsBoolean()
  add: boolean;

  @ApiProperty({
    description: 'Can edit/update data in the module',
    example: true,
  })
  @IsBoolean()
  edit: boolean;

  @ApiProperty({
    description: 'Can delete data in the module',
    example: false,
  })
  @IsBoolean()
  delete: boolean;
}

/**
 * DTO for creating a new role
 */
export class CreateRoleDto {
  @ApiProperty({
    description: 'Role name',
    example: 'Finance Manager',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({
    description: 'Array of module permissions',
    type: [ModulePermissionDto],
    example: [
      {
        module: 'dashboard',
        view: true,
        add: true,
        edit: false,
        delete: false,
      },
      {
        module: 'orders',
        view: true,
        add: true,
        edit: true,
        delete: false,
      },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ModulePermissionDto)
  @IsOptional()
  permissions?: ModulePermissionDto[];
}

/**
 * DTO for updating an existing role
 * Uses PartialType to make all fields optional
 */
export class UpdateRoleDto extends PartialType(CreateRoleDto) {}
