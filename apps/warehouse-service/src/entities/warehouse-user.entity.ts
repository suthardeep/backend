import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { Warehouse } from './warehouse.entity';
import { WarehouseRole } from './warehouse-role.entity';
import { WarehouseUserRole } from '../../../../common/src/enums';

@Entity('warehouse_users')
export class WarehouseUser {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  passwordHash: string;

  @Column({ name: 'first_name', length: 100, nullable: true })
  firstName?: string;

  @Column({ name: 'last_name', length: 100, nullable: true })
  lastName?: string;

  @Column({ nullable: true })
  fullName?: string;

  @Column({
    type: 'enum',
    enum: WarehouseUserRole,
    default: WarehouseUserRole.WAREHOUSE_STAFF,
  })
  role: WarehouseUserRole;

  @Column({ nullable: true })
  warehouseId: string;

  @ManyToOne(() => Warehouse, (warehouse) => warehouse.warehouseUsers)
  @JoinColumn({ name: 'warehouseId' })
  warehouse: Warehouse;

  @Column({ name: 'custom_role_id', nullable: true })
  customRoleId: string | null;

  @ManyToOne(() => WarehouseRole, { nullable: true })
  @JoinColumn({ name: 'custom_role_id' })
  customRole: WarehouseRole | null;

  @ManyToMany(() => WarehouseRole)
  @JoinTable({
    name: 'warehouse_user_roles',
    joinColumn: { name: 'warehouse_user_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'role_id', referencedColumnName: 'id' },
  })
  customRoles: WarehouseRole[];

  @Column({
    name: 'profile_image_url',
    type: 'varchar',
    length: 512,
    nullable: true,
  })
  profileImageUrl: string | null;

  @Column()
  createdByAdminId: string;

  // Note: AdminUser is in a separate microservice
  // Cross-service relationship maintained via createdByAdminId only

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: false })
  allowSensitiveInfo: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
