import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import {
  MediaType,
  UploaderType,
  PlatformType,
} from '../../../../common/src/enums';

@Entity('media_files')
@Index(['group', 'uploadedBy'])
@Index(['uploadedBy', 'createdAt'])
@Index(['uploaderType', 'createdAt'])
@Index(['platformType', 'uploadedBy'])
@Index(['platformType', 'uploaderType', 'createdAt'])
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
  group: string | null; // Folder/gallery name (vendor-documents, products, categories, etc.)

  @Column({
    type: 'enum',
    enum: PlatformType,
    nullable: true,
  })
  platformType: PlatformType | null; // Platform/entity type (vendor, admin, warehouse, customer)

  @Column({ type: 'varchar', length: 36 })
  uploadedBy: string; // User/entity ID who uploaded

  @Column({
    type: 'enum',
    enum: UploaderType,
    default: UploaderType.ADMIN,
  })
  uploaderType: UploaderType;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
