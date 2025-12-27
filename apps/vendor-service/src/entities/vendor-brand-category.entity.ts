import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('vendor_brand_categories')
@Index('idx_brand_id', ['brandId'])
@Index('idx_category_id', ['categoryId'])
@Index('unique_brand_category', ['brandId', 'categoryId'], { unique: true })
export class VendorBrandCategory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  brandId: string;

  @Column({ type: 'varchar', length: 36 })
  categoryId: string;

  @CreateDateColumn()
  createdAt: Date;
}
