import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsNumber, Min, IsEnum, IsOptional } from 'class-validator';
import { ChargeType } from '../entities/pricing-tier.entity';

export class CreatePricingTierDto {
    @ApiProperty({
        description: 'Tier name',
        example: 'Standard Electronics Tier'
    })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({
        description: 'Platform charges amount',
        example: 2.5
    })
    @IsNumber()
    @Min(0)
    platformCharges: number;

    @ApiProperty({
        description: 'Platform charges type',
        enum: ChargeType,
        example: ChargeType.PERCENTAGE
    })
    @IsEnum(ChargeType)
    platformChargesType: ChargeType;

    @ApiProperty({
        description: 'Closing fee amount',
        example: 50
    })
    @IsNumber()
    @Min(0)
    closingFee: number;

    @ApiProperty({
        description: 'Closing fee type',
        enum: ChargeType,
        example: ChargeType.FIXED
    })
    @IsEnum(ChargeType)
    closingFeeType: ChargeType;

    @ApiProperty({
        description: 'Referral fee amount',
        example: 5
    })
    @IsNumber()
    @Min(0)
    referralFee: number;

    @ApiProperty({
        description: 'Referral fee type',
        enum: ChargeType,
        example: ChargeType.PERCENTAGE
    })
    @IsEnum(ChargeType)
    referralFeeType: ChargeType;

    @ApiPropertyOptional({
        description: 'Aavak coins amount',
        example: 1
    })
    @IsNumber()
    @Min(0)
    @IsOptional()
    aavakCoins?: number;

    @ApiPropertyOptional({
        description: 'Aavak coins type',
        enum: ChargeType,
        example: ChargeType.PERCENTAGE
    })
    @IsEnum(ChargeType)
    @IsOptional()
    aavakCoinsType?: ChargeType;
}
