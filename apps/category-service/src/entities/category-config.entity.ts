import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Category } from './category.entity';
import { ReturnPolicyType } from './category.entity';

interface PricingTier {
  minPrice: number;
  maxPrice: number;
  platformCharges: number;
  closingFee: number;
  referralFee: number;
  aavakCoins?: number;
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
  requiredVendorDocuments: string[] | null;

  @Column({ type: 'json', nullable: true })
  mandatoryProductFields: string[] | null;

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

  @Column({ type: 'json' })
  pricingTiers: PricingTier[];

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
