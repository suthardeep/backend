import { ApiProperty } from '@nestjs/swagger';
import { AdminRole } from '../entities/admin-user.entity';

export class AdminProfileResponseDto {
  @ApiProperty({
    description: 'Admin user ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'Admin email address',
    example: 'admin@aavak.com',
  })
  email: string;

  @ApiProperty({
    description: 'First name of the admin',
    example: 'John',
  })
  firstName: string;

  @ApiProperty({
    description: 'Last name of the admin',
    example: 'Doe',
  })
  lastName: string;

  @ApiProperty({
    description: 'Admin role',
    enum: AdminRole,
    example: AdminRole.ADMIN,
  })
  role: AdminRole;

  @ApiProperty({
    description: 'Whether the admin account is active',
    example: true,
  })
  isActive: boolean;

  @ApiProperty({
    description: 'Account creation timestamp',
    example: '2025-01-01T00:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Account last update timestamp',
    example: '2025-01-01T00:00:00.000Z',
  })
  updatedAt: Date;
}
