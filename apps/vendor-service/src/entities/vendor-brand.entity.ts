import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('vendor_brands')
@Index('idx_vendor_id', ['vendorId'])
@Index('idx_brand_name', ['brandName'])
@Index('idx_is_active', ['isActive'])
export class VendorBrand {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  vendorId: string;

  @Column({ type: 'varchar', length: 255 })
  brandName: string;

  @Column({
    type: 'enum',
    enum: ['brandowner', 'manufacturer', 'importer'],
  })
  natureOfBusiness: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  website?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  socialMedia?: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  brandLogoUrl?: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  brandLogoMediaId?: string;

  @Column({
    type: 'tinyint',
    default: 1,
    width: 1,
    transformer: {
      to: (value: boolean) => (value ? 1 : 0),
      from: (value: number) => value === 1,
    },
  })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
