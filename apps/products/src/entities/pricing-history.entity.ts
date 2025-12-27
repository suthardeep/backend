import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('pricing_history')
export class PricingHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  variantId: string;

  @Column({ type: 'varchar', length: 36 })
  productId: string;

  // Old values
  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  oldMrp?: number;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  oldSellingPrice?: number;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  oldAavakCoinsPrice?: number;

  // New values
  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  newMrp?: number;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  newSellingPrice?: number;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  newAavakCoinsPrice?: number;

  // Audit fields
  @Column({ type: 'varchar', length: 36 })
  changedBy: string;

  @Column({
    type: 'enum',
    enum: ['vendor', 'admin'],
  })
  changedByRole: 'vendor' | 'admin';

  @CreateDateColumn({ type: 'datetime' })
  changedAt: Date;

  @Column({ type: 'text', nullable: true })
  reason?: string;
}
