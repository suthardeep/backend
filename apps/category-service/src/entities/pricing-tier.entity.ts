import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    Index,
} from 'typeorm';

export enum ChargeType {
    PERCENTAGE = 'PERCENTAGE',
    FIXED = 'FIXED',
}

@Entity('pricing_tiers')
@Index(['name'], { unique: true })
export class PricingTier {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 255 })
    name: string;

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    platformCharges: number;

    @Column({ type: 'enum', enum: ChargeType })
    platformChargesType: ChargeType;

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    closingFee: number;

    @Column({ type: 'enum', enum: ChargeType })
    closingFeeType: ChargeType;

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    referralFee: number;

    @Column({ type: 'enum', enum: ChargeType })
    referralFeeType: ChargeType;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
    aavakCoins: number;

    @Column({ type: 'enum', enum: ChargeType, default: ChargeType.PERCENTAGE })
    aavakCoinsType: ChargeType;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
