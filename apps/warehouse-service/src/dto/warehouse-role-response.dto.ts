import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ModulePermissionResponseDto {
  @ApiProperty({ example: 'inventory' })
  module: string;

  @ApiProperty({ example: true })
  view: boolean;

  @ApiProperty({ example: true })
  add: boolean;

  @ApiProperty({ example: true })
  edit: boolean;

  @ApiProperty({ example: false })
  delete: boolean;
}

export class WarehouseRoleListItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({
    description: 'Number of warehouse users assigned to this role',
  })
  warehouseUserCount: number;

  @ApiProperty()
  createdAt: Date;
}

export class WarehouseRoleDetailDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ type: [ModulePermissionResponseDto] })
  permissions: ModulePermissionResponseDto[];

  @ApiPropertyOptional()
  createdByWarehouseUserId?: string;

  @ApiProperty()
  createdAt: Date;
}
