import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { WarehouseRolePermission } from './warehouse-role-permission.entity';
import { PermissionAction } from '../../../../common/src/enums';

@Entity('warehouse_permissions')
export class WarehousePermission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 100 })
  name: string;

  @Column({ length: 50 })
  module: string;

  @Column({ type: 'enum', enum: PermissionAction })
  action: PermissionAction;

  @Column({ name: 'frontend_route', length: 255, nullable: true })
  frontendRoute: string;

  @OneToMany(() => WarehouseRolePermission, (rp) => rp.permission)
  rolePermissions: WarehouseRolePermission[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
