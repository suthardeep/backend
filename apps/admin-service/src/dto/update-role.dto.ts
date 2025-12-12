import { IsString, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ModulePermissionDto } from './module-permission.dto';

export class UpdateRoleDto {
  @ApiPropertyOptional({
    description: 'New role name',
    example: 'Senior Finance Manager',
  })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({
    description:
      'Updated permissions by module with boolean flags for each action',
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
        delete: true,
      },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ModulePermissionDto)
  @IsOptional()
  permissions?: ModulePermissionDto[];
}
