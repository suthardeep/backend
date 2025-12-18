import { ApiProperty } from '@nestjs/swagger';
import { ChargeType } from '../entities/pricing-tier.entity';

export class PricingTierResponseDto {
    @ApiProperty()
    id: string;

    @ApiProperty()
    name: string;

    @ApiProperty()
    platformCharges: number;

    @ApiProperty({ enum: ChargeType })
    platformChargesType: ChargeType;

    @ApiProperty()
    closingFee: number;

    @ApiProperty({ enum: ChargeType })
    closingFeeType: ChargeType;

    @ApiProperty()
    referralFee: number;

    @ApiProperty({ enum: ChargeType })
    referralFeeType: ChargeType;

    @ApiProperty()
    aavakCoins: number;

    @ApiProperty({ enum: ChargeType })
    aavakCoinsType: ChargeType;

    @ApiProperty()
    createdAt: Date;

    @ApiProperty()
    updatedAt: Date;
}
