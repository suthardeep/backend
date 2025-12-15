import { IsString, IsNotEmpty, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ModulePermissionDto {
  @ApiProperty({
    description: 'Module name (e.g., dashboard, orders, customers)',
    example: 'orders',
  })
  @IsString()
  @IsNotEmpty()
  module: string;

  @ApiProperty({
    description: 'Can see module in menu/sidebar',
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
    description: 'Can create/edit data in the module',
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
