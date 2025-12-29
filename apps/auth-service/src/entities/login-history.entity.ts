import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('login_history')
export class LoginHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string; // keycloakUserId

  @Column({ nullable: true })
  deviceId?: string;

  @Column({ nullable: true })
  fcmToken?: string;

  @Column({ type: 'varchar', length: 45, nullable: true })
  ipAddress?: string;

  @Column({ nullable: true })
  userAgent?: string;

  @Column({ type: 'enum', enum: ['success', 'failed'], default: 'success' })
  status: string;

  @CreateDateColumn()
  loginAt: Date;
}
