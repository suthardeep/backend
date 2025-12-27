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
 * Module permission DTO for warehouse role-based access control
 */
export class ModulePermissionDto {
  @ApiProperty({
    description: 'Module name (e.g., dashboard, inventory, shipments)',
    example: 'inventory',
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
 * DTO for creating a new warehouse role
 */
export class CreateWarehouseRoleDto {
  @ApiProperty({
    description: 'Role name',
    example: 'Inventory Manager',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({
    description: 'Array of module permissions',
    type: [ModulePermissionDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ModulePermissionDto)
  @IsOptional()
  modulePermissions?: ModulePermissionDto[];
}

/**
 * DTO for updating an existing warehouse role
 * Uses PartialType to make all fields optional
 */
export class UpdateWarehouseRoleDto extends PartialType(
  CreateWarehouseRoleDto,
) {}
