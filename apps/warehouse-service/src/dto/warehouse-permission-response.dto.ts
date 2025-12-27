import { ApiProperty } from '@nestjs/swagger';
import { ModulePermissionResponseDto } from './warehouse-role-response.dto';

export class WarehousePermissionResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  module: string;

  @ApiProperty()
  action: string;

  @ApiProperty()
  frontendRoute: string;
}

export class GroupedWarehousePermissionsDto {
  @ApiProperty({ type: [ModulePermissionResponseDto] })
  permissions: ModulePermissionResponseDto[];
}
