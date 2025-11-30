export class WarehouseResponseDto {
  id: string;
  name: string;
  code?: string;
  address?: {
    street: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  phone?: string;
  email?: string;
  isActive: boolean;
  createdByAdminId: string;
  createdAt: Date;
  updatedAt: Date;
}
