import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { WarehouseUser } from './warehouse-user.entity';
import { WarehouseRolePermission } from './warehouse-role-permission.entity';

@Entity('warehouse_roles')
export class WarehouseRole {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 100 })
  name: string;

  @Column({ name: 'created_by_warehouse_user_id', nullable: true })
  createdByWarehouseUserId: string;

  @ManyToOne(() => WarehouseUser, { nullable: true })
  @JoinColumn({ name: 'created_by_warehouse_user_id' })
  creator: WarehouseUser;

  @OneToMany(() => WarehouseRolePermission, (rp) => rp.role, { cascade: true })
  rolePermissions: WarehouseRolePermission[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
