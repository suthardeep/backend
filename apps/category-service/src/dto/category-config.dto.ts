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
import { ChargeType } from '../entities/pricing-tier.entity';

// Pricing Tier details DTO
export class PricingTierDto {
  @ApiProperty({ description: 'Tier ID', example: 'uuid-123' })
  id: string;

  @ApiProperty({ description: 'Tier name', example: 'Fashion Tier' })
  name: string;

  @ApiProperty({ description: 'Platform charges value', example: 5 })
  platformCharges: number;

  @ApiProperty({
    description: 'Platform charges type',
    enum: ChargeType,
    example: ChargeType.PERCENTAGE,
  })
  platformChargesType: ChargeType;

  @ApiProperty({ description: 'Closing fee value', example: 10 })
  closingFee: number;

  @ApiProperty({
    description: 'Closing fee type',
    enum: ChargeType,
    example: ChargeType.FIXED,
  })
  closingFeeType: ChargeType;

  @ApiProperty({ description: 'Referral fee value', example: 3 })
  referralFee: number;

  @ApiProperty({
    description: 'Referral fee type',
    enum: ChargeType,
    example: ChargeType.PERCENTAGE,
  })
  referralFeeType: ChargeType;

  @ApiProperty({ description: 'Aavak coins reward', example: 100 })
  aavakCoins: number;
}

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

  @ApiPropertyOptional({
    description: 'Pricing tier details',
    type: () => PricingTierDto,
  })
  @IsOptional()
  tier?: PricingTierDto;

  @ApiPropertyOptional({
    description: 'Pricing tier ID (for CREATE/UPDATE)',
    example: '8a15b752-6172-4e2d-a255-2eec3ab18ace',
  })
  @IsOptional()
  @IsString()
  tierId?: string;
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

export class VendorDocumentGroupDto {
  @ApiProperty({ description: 'Group name', example: 'Certificates' })
  @IsString()
  groupName: string;

  @ApiProperty({
    description: 'List of required document names',
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  documents: string[];
}

export class ProductFieldGroupDto {
  @ApiProperty({ description: 'Group name', example: 'Basic Info' })
  @IsString()
  groupName: string;

  @ApiProperty({
    description: 'List of mandatory field names',
    type: [String],
    example: ['Fabric Material', 'Color', 'Brand'],
  })
  @IsArray()
  @IsString({ each: true })
  fieldNames: string[];
}

// Now CategoryConfigDto can reference them
export class CategoryConfigDto {
  @ApiPropertyOptional({
    description: 'Required vendor documents grouped',
    type: [VendorDocumentGroupDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VendorDocumentGroupDto)
  requiredVendorDocuments?: VendorDocumentGroupDto[];

  @ApiPropertyOptional({
    description: 'Mandatory product fields grouped',
    type: [ProductFieldGroupDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductFieldGroupDto)
  mandatoryProductFields?: ProductFieldGroupDto[];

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
