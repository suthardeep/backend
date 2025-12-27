import {
  IsString,
  IsOptional,
  IsUUID,
  IsNotEmpty,
  IsEnum,
  IsInt,
  IsNumber,
  IsArray,
  ValidateNested,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ReturnPolicyType } from '../entities/category.entity';
import { CreatePricingTierDto } from './pricing-tier.dto';
import {
  VendorDocumentGroupDto,
  ProductFieldGroupDto,
} from './category-config.dto';

export class CreateCategoryDto {
  @ApiProperty({
    description: 'Category name',
    example: 'Electronics',
  })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiPropertyOptional({
    description: 'Parent category UUID (for creating hierarchy)',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsUUID()
  parentId?: string;

  @ApiPropertyOptional({
    description: 'Required vendor documents for this category',
    type: [VendorDocumentGroupDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VendorDocumentGroupDto)
  requiredVendorDocuments?: VendorDocumentGroupDto[];

  @ApiPropertyOptional({
    description: 'Mandatory product fields for this category',
    type: [ProductFieldGroupDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductFieldGroupDto)
  mandatoryProductFields?: ProductFieldGroupDto[];

  @ApiPropertyOptional({
    description: 'Return policy type',
    enum: ReturnPolicyType,
    example: ReturnPolicyType.RETURN_REPLACE,
  })
  @IsOptional()
  @IsEnum(ReturnPolicyType)
  returnPolicy?: ReturnPolicyType;

  @ApiPropertyOptional({
    description: 'Return/replacement period in days',
    example: 7,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  returnReplacePeriodDays?: number;

  @ApiPropertyOptional({
    description: 'Minimum price for products in this category',
    example: 100,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  minPrice?: number;

  @ApiPropertyOptional({
    description: 'Maximum price for products in this category',
    example: 10000,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  maxPrice?: number;

  @ApiPropertyOptional({
    description:
      'Pricing tiers configuration with platform charges, fees, and rewards',
    type: [CreatePricingTierDto],
    example: [
      {
        minPrice: 0,
        maxPrice: 10000,
        platformCharges: 2.5,
        closingFee: 50,
        referralFee: 5,
        aavakCoins: 1,
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePricingTierDto)
  pricingTiers?: CreatePricingTierDto[];

  @ApiPropertyOptional({
    description: 'Delivery charges by region',
    example: { local: 50, regional: 100, national: 200 },
  })
  @IsOptional()
  deliveryCharges?: {
    local?: number;
    regional?: number;
    national?: number;
  };

  @ApiPropertyOptional({
    description: 'Category images',
    type: [String],
    example: ['https://example.com/image1.jpg'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[];

  @ApiPropertyOptional({
    description: 'Child categories (for tree creation)',
    type: [CreateCategoryDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateCategoryDto)
  children?: CreateCategoryDto[];
}
