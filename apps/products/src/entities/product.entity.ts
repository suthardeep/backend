import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    Index,
} from 'typeorm';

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

    @Column({ type: 'boolean', default: false })
    hasBrand: boolean;

    @Column({ type: 'varchar', length: 100, nullable: true })
    brandName?: string;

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

    // Status
    @Column({
        type: 'enum',
        enum: ['draft', 'submitted', 'approved', 'active', 'inactive', 'archived'],
        default: 'draft',
    })
    status: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
