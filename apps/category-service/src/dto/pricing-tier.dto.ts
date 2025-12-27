import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsNumber,
  Min,
  IsEnum,
  IsOptional,
} from 'class-validator';
import { ChargeType } from '../entities/pricing-tier.entity';

/**
 * DTO for creating a new pricing tier
 */
export class CreatePricingTierDto {
  @ApiProperty({
    description: 'Tier name',
    example: 'Standard Electronics Tier',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Platform charges amount',
    example: 2.5,
  })
  @IsNumber()
  @Min(0)
  platformCharges: number;

  @ApiProperty({
    description: 'Platform charges type',
    enum: ChargeType,
    example: 'PERCENTAGE',
  })
  @IsEnum(ChargeType)
  platformChargesType: ChargeType;

  @ApiProperty({
    description: 'Closing fee (flat amount)',
    example: 50,
  })
  @IsNumber()
  @Min(0)
  closingFee: number;

  @ApiProperty({
    description: 'Closing fee type',
    enum: ChargeType,
    example: 'FIXED',
  })
  @IsEnum(ChargeType)
  closingFeeType: ChargeType;

  @ApiProperty({
    description: 'Referral fee (percentage)',
    example: 5,
  })
  @IsNumber()
  @Min(0)
  referralFee: number;

  @ApiProperty({
    description: 'Referral fee type',
    enum: ChargeType,
    example: 'PERCENTAGE',
  })
  @IsEnum(ChargeType)
  referralFeeType: ChargeType;

  @ApiProperty({
    description: 'Aavak coins user gets (percentage of order value)',
    example: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  aavakCoins?: number;
}

/**
 * DTO for updating an existing pricing tier
 * Uses PartialType to make all fields optional
 */
export class UpdatePricingTierDto extends PartialType(CreatePricingTierDto) {}
