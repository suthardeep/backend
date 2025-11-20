import { AdminRole } from '../../../database/admin/entities/admin-user.entity';

export class AdminProfileResponseDto {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
