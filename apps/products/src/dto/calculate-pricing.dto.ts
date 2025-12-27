import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { DimensionsDto } from './update-variant-pricing.dto';

export class CalculatePricingDto {
  @ApiProperty({
    description: 'Variant ID (optional for mock calculation)',
    example: '7f6e304d-8106-46c2-8704-ffeb63a53c42',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  variantId?: string;

  @ApiProperty({
    description: 'Maximum Retail Price in paise',
    example: 2499900,
  })
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  mrp: number;

  @ApiProperty({
    description: 'Selling price in paise',
    example: 2199900,
  })
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  sellingPrice: number;

  @ApiProperty({
    description: 'Price in Aavak coins',
    example: 500,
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
  @IsNotEmpty()
  localCost: number;

  @ApiProperty({
    description: 'Regional delivery cost in paise',
    example: 8000,
  })
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  regionalCost: number;

  @ApiProperty({
    description: 'National delivery cost in paise',
    example: 12000,
  })
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  nationalCost: number;

  @ApiProperty({
    description: 'Package dimensions',
    type: DimensionsDto,
  })
  @ValidateNested()
  @Type(() => DimensionsDto)
  dimensions: DimensionsDto;
}
