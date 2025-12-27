import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { WarehouseUserRole } from '../../../../common/src/enums';
import { ModulePermissionResponseDto } from './warehouse-role-response.dto';

export class WarehouseStaffRoleDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ type: [ModulePermissionResponseDto] })
  permissions: ModulePermissionResponseDto[];
}

export class WarehouseStaffListItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  email: string;

  @ApiPropertyOptional()
  firstName?: string;

  @ApiPropertyOptional()
  lastName?: string;

  @ApiPropertyOptional()
  fullName?: string;

  @ApiProperty({ enum: WarehouseUserRole })
  role: WarehouseUserRole;

  @ApiPropertyOptional()
  warehouseId?: string;

  @ApiPropertyOptional({ type: [String] })
  customRoleNames?: string[];

  @ApiPropertyOptional()
  profileImageUrl?: string;

  @ApiProperty()
  isActive: boolean;

  @ApiPropertyOptional()
  allowSensitiveInfo?: boolean;

  @ApiProperty()
  createdAt: Date;
}

export class WarehouseStaffDetailDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  email: string;

  @ApiPropertyOptional()
  firstName?: string;

  @ApiPropertyOptional()
  lastName?: string;

  @ApiPropertyOptional()
  fullName?: string;

  @ApiProperty({ enum: WarehouseUserRole })
  role: WarehouseUserRole;

  @ApiPropertyOptional()
  warehouseId?: string;

  @ApiPropertyOptional({ type: [WarehouseStaffRoleDto] })
  customRoles?: WarehouseStaffRoleDto[];

  @ApiPropertyOptional()
  profileImageUrl?: string | null;

  @ApiProperty()
  isActive: boolean;

  @ApiPropertyOptional()
  allowSensitiveInfo?: boolean;

  @ApiProperty()
  createdAt: Date;
}
