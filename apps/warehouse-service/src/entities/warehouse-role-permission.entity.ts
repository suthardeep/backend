import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { WarehouseRole } from './warehouse-role.entity';
import { WarehousePermission } from './warehouse-permission.entity';

@Entity('warehouse_role_permissions')
export class WarehouseRolePermission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'role_id' })
  roleId: string;

  @Column({ name: 'permission_id' })
  permissionId: string;

  @ManyToOne(() => WarehouseRole, (role) => role.rolePermissions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'role_id' })
  role: WarehouseRole;

  @ManyToOne(
    () => WarehousePermission,
    (permission) => permission.rolePermissions,
    {
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'permission_id' })
  permission: WarehousePermission;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
