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
import { AdminUser } from '../../admin/entities/admin-user.entity';
import { WarehouseUser } from './warehouse-user.entity';

@Entity('warehouses')
export class Warehouse {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  name: string;

  @Column({ nullable: true })
  code?: string;

  @Column({ type: 'json', nullable: true })
  address?: {
    street: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };

  @Column({ nullable: true })
  phone?: string;

  @Column({ nullable: true })
  email?: string;

  @Column({ default: true })
  isActive: boolean;

  @Column()
  createdByAdminId: string;

  @ManyToOne(() => AdminUser, (admin) => admin.warehouses)
  @JoinColumn({ name: 'createdByAdminId' })
  createdByAdmin: AdminUser;

  @OneToMany(() => WarehouseUser, (warehouseUser) => warehouseUser.warehouse)
  warehouseUsers: WarehouseUser[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
