import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsArray,
  ValidateNested,
  IsOptional,
  IsEnum,
  IsInt,
  IsNumber,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ReturnPolicyType } from '../entities/category.entity';
import { PricingTierDto } from './pricing-tier.dto';

// Define these classes FIRST before CategoryConfigDto uses them
export class PricingDto {
  @ApiProperty({ description: 'Minimum price', example: 100 })
  @IsNumber()
  @Min(0)
  min: number;

  @ApiProperty({ description: 'Maximum price', example: 10000 })
  @IsNumber()
  @Min(0)
  max: number;

  @ApiProperty({
    description: 'Pricing tiers',
    type: [PricingTierDto],
    example: [
      {
        platformCharges: 2.5,
        closingFee: 50,
        referralFee: 5,
        aavakCoins: 1,
      },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PricingTierDto)
  tiers: PricingTierDto[];
}

export class ChargesDto {
  @ApiProperty({ description: 'Local delivery charge', example: 20 })
  @IsNumber()
  @Min(0)
  local: number;

  @ApiProperty({ description: 'Regional delivery charge', example: 30 })
  @IsNumber()
  @Min(0)
  regional: number;

  @ApiProperty({ description: 'National delivery charge', example: 50 })
  @IsNumber()
  @Min(0)
  national: number;
}

// Now CategoryConfigDto can reference them
export class CategoryConfigDto {
  @ApiPropertyOptional({
    description: 'Required vendor documents',
    type: [String],
    example: ['GST Certificate', 'Trade License'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requiredVendorDocuments?: string[];

  @ApiPropertyOptional({
    description: 'Mandatory product fields',
    type: [String],
    example: ['brand', 'model', 'warranty'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  mandatoryProductFields?: string[];

  @ApiProperty({
    description: 'Return/replacement policy',
    enum: ReturnPolicyType,
    enumName: 'ReturnPolicyType',
    example: ReturnPolicyType.RETURN_REPLACE,
  })
  @IsEnum(ReturnPolicyType)
  returnPolicy: ReturnPolicyType;

  @ApiPropertyOptional({
    description: 'Return/replacement period in days',
    example: 7,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  returnReplacePeriodDays?: number;

  @ApiProperty({ description: 'Pricing configuration' })
  @ValidateNested()
  @Type(() => PricingDto)
  pricing: PricingDto;

  @ApiProperty({ description: 'Delivery charges by region' })
  @ValidateNested()
  @Type(() => ChargesDto)
  charges: ChargesDto;
}
