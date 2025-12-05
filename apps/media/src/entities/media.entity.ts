import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { MediaType, MediaStatus } from '../enums/media.enum';

// Export enums so they can be imported from this entity file
export { MediaType, MediaStatus };

@Entity('media_files')
@Index(['group', 'associatedEntityId'])
@Index(['uploadedBy', 'createdAt'])
@Index(['uploaderType', 'createdAt'])
@Index(['status'])
@Index(['ssoUserId'])
export class MediaFile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  originalName: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  fileName: string; // S3 key

  @Column({ type: 'varchar', length: 500 })
  s3Url: string; // Full S3 URL

  @Column({ type: 'varchar', length: 100 })
  mimeType: string;

  @Column({ type: 'bigint' })
  fileSize: number;

  @Column({
    type: 'enum',
    enum: MediaType,
    default: MediaType.IMAGE,
  })
  type: MediaType;

  @Column({ type: 'varchar', length: 100, nullable: true })
  group: string | null; // vendor, product, category

  @Column({ type: 'varchar', length: 36, nullable: true })
  associatedEntityId: string | null; // vendor ID, product ID

  @Column({ type: 'varchar', length: 36 })
  uploadedBy: string; // Business entity ID (vendor.id, customer.id, admin.id)

  @Column({ type: 'varchar', length: 36, nullable: true })
  ssoUserId: string | null; // SSO user reference for traceability

  @Column({
    type: 'enum',
    enum: ['vendor', 'customer', 'admin'],
    default: 'admin',
  })
  uploaderType: 'vendor' | 'customer' | 'admin'; // User type for easy filtering

  @Column({
    type: 'enum',
    enum: MediaStatus,
    default: MediaStatus.ACTIVE,
  })
  status: MediaStatus;

  @Column({ type: 'text', nullable: true })
  metadata: string | null; // JSON string for additional data

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
