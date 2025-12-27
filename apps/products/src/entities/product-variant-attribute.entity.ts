import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('product_variant_attributes')
@Index(['productId', 'attributeKey', 'attributeValue'])
@Index(['variantId'])
export class ProductVariantAttribute {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'uuid' })
  variantId: string;

  @Column({ type: 'uuid' })
  productId: string;

  @Column({ type: 'varchar', length: 50 })
  attributeKey: string;

  @Column({ type: 'varchar', length: 100 })
  attributeValue: string;

  @CreateDateColumn()
  createdAt: Date;
}
