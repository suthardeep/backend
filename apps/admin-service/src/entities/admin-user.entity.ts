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
import { Role } from './role.entity';
import { AdminRole } from '../../../../common/src/enums';

@Entity('admin_users')
export class AdminUser {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  passwordHash: string;

  @Column({ name: 'first_name', length: 100 })
  firstName: string;

  @Column({ name: 'last_name', length: 100 })
  lastName: string;

  @Column({
    type: 'enum',
    enum: AdminRole,
    default: AdminRole.ADMIN,
  })
  role: AdminRole;

  @Column({ name: 'custom_role_id', nullable: true })
  customRoleId: string | null;

  @ManyToOne(() => Role, { nullable: true })
  @JoinColumn({ name: 'custom_role_id' })
  customRole: Role | null;

  @ManyToMany(() => Role)
  @JoinTable({
    name: 'admin_user_roles',
    joinColumn: { name: 'admin_user_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'role_id', referencedColumnName: 'id' },
  })
  customRoles: Role[];

  @Column({
    name: 'profile_image_url',
    type: 'varchar',
    length: 512,
    nullable: true,
  })
  profileImageUrl: string | null;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: false })
  allowSensitiveInfo: boolean;

  // Note: Warehouses and warehouse users are in separate microservices
  // Cross-service relationships are maintained via IDs, not TypeORM relations

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
