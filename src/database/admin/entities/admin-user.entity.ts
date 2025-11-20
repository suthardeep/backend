import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Warehouse } from '../../warehouse/entities/warehouse.entity';
import { WarehouseUser } from '../../warehouse/entities/warehouse-user.entity';

export enum AdminRole {
  SUPER_ADMIN = 'super_admin',
  ADMIN = 'admin',
}

@Entity('admin_users')
export class AdminUser {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  passwordHash: string;

  @Column()
  fullName: string;

  @Column({
    type: 'enum',
    enum: AdminRole,
    default: AdminRole.ADMIN,
  })
  role: AdminRole;

  @Column({ default: true })
  isActive: boolean;

  @OneToMany(() => Warehouse, (warehouse) => warehouse.createdByAdmin)
  warehouses: Warehouse[];

  @OneToMany(
    () => WarehouseUser,
    (warehouseUser) => warehouseUser.createdByAdmin,
  )
  createdWarehouseUsers: WarehouseUser[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
