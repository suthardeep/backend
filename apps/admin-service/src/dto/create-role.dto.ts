import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ModulePermissionDto } from './module-permission.dto';

export class CreateRoleDto {
  @ApiProperty({
    description: 'Role name',
    example: 'Finance Manager',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({
    description: 'Permissions by module with boolean flags for each action',
    type: [ModulePermissionDto],
    example: [
      {
        module: 'dashboard',
        view: true,
        read: true,
        edit: false,
        delete: false,
      },
      {
        module: 'orders',
        view: true,
        read: true,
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
