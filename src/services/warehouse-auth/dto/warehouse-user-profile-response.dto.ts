import { WarehouseUserRole } from '../../../database/warehouse/entities/warehouse-user.entity';

export class WarehouseUserProfileResponseDto {
  id: string;
  email: string;
  fullName: string;
  role: WarehouseUserRole;
  warehouseId: string;
  warehouse?: {
    id: string;
    name: string;
    code?: string;
  };
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
