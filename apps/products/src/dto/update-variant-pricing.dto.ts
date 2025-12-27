import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class DimensionsDto {
  @ApiProperty({
    description: 'Length in centimeters',
    example: 30,
    minimum: 0.1,
    maximum: 500,
  })
  @IsNumber()
  @Min(0.1)
  @Max(500)
  length: number;

  @ApiProperty({
    description: 'Width in centimeters',
    example: 25,
    minimum: 0.1,
    maximum: 500,
  })
  @IsNumber()
  @Min(0.1)
  @Max(500)
  width: number;

  @ApiProperty({
    description: 'Height in centimeters',
    example: 5,
    minimum: 0.1,
    maximum: 500,
  })
  @IsNumber()
  @Min(0.1)
  @Max(500)
  height: number;

  @ApiProperty({
    description: 'Weight in kilograms',
    example: 0.3,
    minimum: 0.001,
    maximum: 1000,
  })
  @IsNumber()
  @Min(0.001)
  @Max(1000)
  weight: number;
}

export class DeliveryChargeDto {
  @ApiProperty({
    description: 'Number of units delivered',
    example: 1,
  })
  @IsNumber()
  @Min(1)
  unitDelivered: number;

  @ApiProperty({
    description: 'Delivery cost in paise',
    example: 5000,
  })
  @IsNumber()
  @Min(0)
  cost: number;
}

export class DeliveryChargesDto {
  @ApiProperty({
    description: 'Local delivery charges',
    type: DeliveryChargeDto,
  })
  @ValidateNested()
  @Type(() => DeliveryChargeDto)
  local: DeliveryChargeDto;

  @ApiProperty({
    description: 'Regional delivery charges',
    type: DeliveryChargeDto,
  })
  @ValidateNested()
  @Type(() => DeliveryChargeDto)
  regional: DeliveryChargeDto;

  @ApiProperty({
    description: 'National delivery charges',
    type: DeliveryChargeDto,
  })
  @ValidateNested()
  @Type(() => DeliveryChargeDto)
  national: DeliveryChargeDto;
}

export class VariantPricingDto {
  @ApiProperty({
    description: 'Variant ID',
    example: 'variant-uuid-1',
  })
  @IsUUID()
  @IsNotEmpty()
  variantId: string;

  @ApiProperty({
    description: 'Maximum Retail Price in paise',
    example: 199900,
  })
  @IsNumber()
  @Min(0)
  mrp: number;

  @ApiProperty({
    description: 'Selling price in paise',
    example: 149900,
  })
  @IsNumber()
  @Min(0)
  sellingPrice: number;

  @ApiProperty({
    description: 'Price in Aavak coins',
    example: 1000,
    required: false,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  aavakCoinsPrice?: number;

  @ApiProperty({
    description: 'Local delivery cost in paise',
    example: 5000,
  })
  @IsNumber()
  @Min(0)
  localCost: number;

  @ApiProperty({
    description: 'Regional delivery cost in paise',
    example: 10000,
  })
  @IsNumber()
  @Min(0)
  regionalCost: number;

  @ApiProperty({
    description: 'National delivery cost in paise',
    example: 15000,
  })
  @IsNumber()
  @Min(0)
  nationalCost: number;

  @ApiProperty({
    description: 'Package dimensions',
    type: DimensionsDto,
  })
  @ValidateNested()
  @Type(() => DimensionsDto)
  dimensions: DimensionsDto;
}

export class UpdateVariantPricingDto {
  @ApiProperty({
    description: 'Array of variant pricing data',
    type: [VariantPricingDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VariantPricingDto)
  variants: VariantPricingDto[];
}
