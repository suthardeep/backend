import { WarehouseUserRole } from '../../../../common/src/enums';

export class WarehouseUserProfileResponseDto {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  role: WarehouseUserRole;
  warehouseId: string;
  warehouse?: {
    id: string;
    name: string;
    code?: string;
  };
  isActive: boolean;
  allowSensitiveInfo?: boolean;
  createdAt: Date;
  updatedAt: Date;
}
