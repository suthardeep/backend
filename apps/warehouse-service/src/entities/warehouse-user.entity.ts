import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Warehouse } from './warehouse.entity';
import { WarehouseUserRole } from '../../../../common/src/enums';

@Entity('warehouse_users')
export class WarehouseUser {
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
    enum: WarehouseUserRole,
    default: WarehouseUserRole.WAREHOUSE_STAFF,
  })
  role: WarehouseUserRole;

  @Column({ nullable: true })
  warehouseId: string;

  @ManyToOne(() => Warehouse, (warehouse) => warehouse.warehouseUsers)
  @JoinColumn({ name: 'warehouseId' })
  warehouse: Warehouse;

  @Column()
  createdByAdminId: string;

  // Note: AdminUser is in a separate microservice
  // Cross-service relationship maintained via createdByAdminId only

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
