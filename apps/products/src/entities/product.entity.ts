import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { ProductStatus } from '../../../../common/src/enums/product-status.enum';
import { ProductVariant } from './product-variant.entity';

export interface CategoryInfo {
  id: string;
  name: string;
  image?: string;
}

@Entity('products')
@Index(['vendorId', 'externalSku'], { unique: true })
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Step 1: Basic Information
  @Column({ type: 'varchar', length: 500 })
  name: string;

  @Column({ type: 'uuid' })
  categoryId: string;

  @Column({ type: 'varchar', length: 100 })
  externalSku: string;

  @Column({ type: 'boolean', default: false })
  hasVariants: boolean;

  @Column({ type: 'varchar', length: 100, nullable: true })
  brandName?: string;

  @Column({ type: 'uuid', nullable: true })
  brandId?: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  brandLogoUrl?: string;

  @Column({ type: 'simple-json', nullable: true })
  categoryPath?: string[];

  @Column({ type: 'simple-json', nullable: true })
  categories?: CategoryInfo[];

  @Column({ type: 'json', nullable: true })
  customFields?: Array<{
    groupName: string;
    fields: Record<string, string>;
  }>;

  @Column({ type: 'uuid', nullable: true })
  vendorId?: string;

  @Column({ type: 'uuid', nullable: true })
  createdByAdminId?: string;

  @Column({ type: 'enum', enum: ['vendor', 'admin'] })
  createdBy: 'vendor' | 'admin';

  // Step 2: Basic Details
  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'json', nullable: true })
  bulletPoints?: string[];

  @Column({ type: 'json', nullable: true })
  mediaUrls?: string[];

  @Column({ type: 'varchar', length: 100, nullable: true })
  modelNumber?: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  modelName?: string;

  @Column({ type: 'boolean', default: false })
  isFragile: boolean;

  @Column({ type: 'varchar', length: 200, nullable: true })
  manufacturerName?: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  packerDetails?: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  importerDetails?: string;

  @Column({ type: 'json', nullable: true })
  tags?: string[];

  @Column({ type: 'varchar', length: 8, nullable: true })
  hsnCode?: string;

  @Column({ type: 'int', nullable: true })
  gstRate?: number;

  @Column({ type: 'varchar', length: 50, nullable: true })
  cessCode?: string;

  // Denormalized fields for performance
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  minPrice: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  maxPrice: number;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  avgRating: number;

  @Column({ type: 'int', default: 0 })
  reviewCount: number;

  @Column({ type: 'int', default: 0 })
  viewCount: number;

  @Column({ type: 'int', default: 0 })
  soldCount: number;

  // Admin Approval/Rejection Tracking
  @Column({ type: 'timestamp', nullable: true })
  approvedAt?: Date;

  @Column({ type: 'uuid', nullable: true })
  approvedBy?: string;

  @Column({ type: 'timestamp', nullable: true })
  rejectedAt?: Date;

  @Column({ type: 'uuid', nullable: true })
  rejectedBy?: string;

  @Column({ type: 'text', nullable: true })
  rejectionReason?: string;

  @Column({ type: 'json', nullable: true })
  rejectedFields?: string[];

  @Column({ type: 'text', nullable: true })
  adminNotes?: string;

  // Status
  @Column({
    type: 'enum',
    enum: ProductStatus,
    default: ProductStatus.DRAFT,
  })
  status: ProductStatus;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => ProductVariant, (variant) => variant.product)
  variants: ProductVariant[];
}
