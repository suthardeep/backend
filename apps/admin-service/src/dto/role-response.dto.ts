import { ApiProperty } from '@nestjs/swagger';

export class ModulePermissionResponseDto {
  @ApiProperty({
    description: 'Module name',
    example: 'dashboard',
  })
  module: string;

  @ApiProperty({
    description: 'Can see module in menu',
    example: true,
  })
  view: boolean;

  @ApiProperty({
    description: 'Can add/create new items in the module',
    example: true,
  })
  add: boolean;

  @ApiProperty({
    description: 'Can create/edit data',
    example: false,
  })
  edit: boolean;

  @ApiProperty({
    description: 'Can delete data',
    example: false,
  })
  delete: boolean;
}

export class RoleListItemDto {
  @ApiProperty({
    description: 'Role ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id: string;

  @ApiProperty({
    description: 'Role name',
    example: 'Finance Manager',
  })
  name: string;

  @ApiProperty({
    description: 'Number of admin users assigned to this role',
    example: 5,
  })
  adminUserCount: number;

  @ApiProperty({
    description: 'Role creation timestamp',
    example: '2025-12-11T10:00:00Z',
  })
  createdAt: Date;
}

export class RoleDetailDto {
  @ApiProperty({
    description: 'Role ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id: string;

  @ApiProperty({
    description: 'Role name',
    example: 'Finance Manager',
  })
  name: string;

  @ApiProperty({
    description: 'Permissions by module with boolean flags',
    type: [ModulePermissionResponseDto],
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
  permissions: ModulePermissionResponseDto[];

  @ApiProperty({
    description: 'ID of the admin user who created this role',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  createdBy: string;

  @ApiProperty({
    description: 'Role creation timestamp',
    example: '2025-12-11T10:00:00Z',
  })
  createdAt: Date;
}
