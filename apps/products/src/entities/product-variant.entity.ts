import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
  VersionColumn,
} from 'typeorm';
import { Product } from './product.entity';

@Entity('product_variants')
@Index(['productId'])
@Index(['aavakSku'], { unique: true })
@Index(['vendorId', 'sellerSku'], { unique: true })
@Index(['productId', 'isActive'])
export class ProductVariant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  productId: string;

  @Column({ type: 'uuid', nullable: true })
  vendorId?: string;

  @Column({ type: 'uuid', nullable: true })
  createdByAdminId?: string;

  @Column({ type: 'enum', enum: ['vendor', 'admin'], default: 'vendor' })
  createdBy: 'vendor' | 'admin';

  // SKU Identifiers
  @Column({ type: 'varchar', length: 100 })
  aavakSku: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  sellerSku?: string;

  // Variant Attributes (size, color, material, pattern, fit, sleeve, etc.)
  @Column({
    type: 'json',
    transformer: {
      to: (value: Record<string, any> | undefined) =>
        value ? JSON.stringify(value) : '{}',
      from: (value: any): Record<string, any> => {
        // Handle null, undefined, empty string
        if (!value) return {};
        // If already an object (some MySQL drivers return parsed JSON)
        if (typeof value === 'object') return value as Record<string, any>;
        // Try to parse string JSON
        try {
          return typeof value === 'string'
            ? (JSON.parse(value) as Record<string, any>)
            : {};
        } catch {
          return {};
        }
      },
    },
  })
  attributes: Record<string, any>;

  // Legal & Targeting
  @Column({ type: 'varchar', length: 50, nullable: true })
  targetAge?: string;

  @Column({
    type: 'enum',
    enum: ['Unisex', 'Male', 'Female'],
    nullable: true,
  })
  targetGender?: string;

  @Column({ type: 'varchar', length: 13, nullable: true })
  eanUpc?: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  // Pricing (in paise)
  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  mrp?: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  sellingPrice?: number;

  @Column({ type: 'int', nullable: true })
  aavakCoinsPrice?: number;

  // Delivery Charges
  @Column({ type: 'json', nullable: true })
  deliveryCharges?: {
    local: { unitDelivered: number; cost: number };
    regional: { unitDelivered: number; cost: number };
    national: { unitDelivered: number; cost: number };
  };

  @Column({ type: 'boolean', default: false })
  withoutDeliveredPrice: boolean;

  // Dimensions
  @Column({ type: 'json', nullable: true })
  dimensions?: {
    weight: number; // kg
    length: number; // cm
    width: number;
    height: number;
  };

  // Inventory/Stock
  @Column({ type: 'int', default: 0 })
  quantity: number;

  @Column({ type: 'int', default: 0 })
  reservedQuantity: number;

  @VersionColumn()
  version: number;

  get availableQuantity(): number {
    return this.quantity - this.reservedQuantity;
  }

  // Media (variant-specific images/videos)
  @Column({ type: 'json', nullable: true })
  mediaUrls?: string[];

  // Status
  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne(() => Product)
  @JoinColumn({ name: 'productId' })
  product: Product;
}
