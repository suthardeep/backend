import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Category } from './category.entity';
import { PricingTier } from './pricing-tier.entity';
import { ReturnPolicyType } from './category.entity';

export interface IsVendorDocumentGroup {
  groupName: string;
  documents: string[];
}

export interface IsProductFieldGroup {
  groupName: string;
  fieldNames: string[];
}

@Entity('category_config')
export class CategoryConfig {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', unique: true })
  categoryId: string;

  @OneToOne(() => Category)
  @JoinColumn({ name: 'categoryId' })
  category: Category;

  // Required Details
  @Column({ type: 'json', nullable: true })
  requiredVendorDocuments: IsVendorDocumentGroup[] | null;

  @Column({ type: 'json', nullable: true })
  mandatoryProductFields: IsProductFieldGroup[] | null;

  // Return/Replacement Options
  @Column({
    type: 'enum',
    enum: ReturnPolicyType,
    default: ReturnPolicyType.NO_RETURN,
  })
  returnPolicy: ReturnPolicyType;

  @Column({ type: 'int', nullable: true })
  returnReplacePeriodDays: number | null;

  // Pricing
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  minPrice: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  maxPrice: number;

  @Column({ type: 'uuid', nullable: true })
  pricingTierId: string | null;

  @ManyToOne(() => PricingTier)
  @JoinColumn({ name: 'pricingTierId' })
  pricingTier?: PricingTier;

  // Charges
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  localCharge: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  regionalCharge: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  nationalCharge: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
