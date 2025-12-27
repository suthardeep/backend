import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('aavak_users')
export class AavakUser {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, nullable: true })
  keycloakUserId?: string;

  @Column({ length: 15, unique: true })
  phone: string;

  @Column({ nullable: true })
  email?: string;

  @Column({ nullable: true })
  fullName?: string;

  @Column({ type: 'json' })
  platforms: string[]; // ['aavak-retail-vendor', 'aavak-finance', 'aavak-insurance']

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: false })
  emailVerified: boolean;

  @Column({ default: false })
  phoneVerified: boolean;

  // Device tracking fields for cross-platform login
  @Column({ nullable: true })
  deviceId?: string;

  @Column({ nullable: true })
  fcmToken?: string;

  @Column({ nullable: true, length: 512 })
  hashToken?: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
