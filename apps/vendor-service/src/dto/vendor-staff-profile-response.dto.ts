import { VendorStaffRole } from '../../../../common/src/enums';

export class VendorStaffProfileResponseDto {
  id: string;
  email: string;
  fullName: string;
  role: VendorStaffRole;
  vendorId: string;
  vendor?: {
    id: string;
    businessName?: string;
    email?: string;
  };
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
