import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateVariantDetailItemDto {
  @ApiProperty({ description: 'Variant ID', example: 'variant-uuid-123' })
  @IsUUID()
  @IsNotEmpty()
  variantId: string;

  @ApiProperty({
    description: 'Vendor SKU for this variant',
    example: 'VENDOR-XS-WHITE-001',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  sellerSku: string;

  @ApiProperty({
    description: 'Target age group',
    example: 'Adults (20-59)',
    required: false,
  })
  @IsString()
  @IsOptional()
  targetAge?: string;

  @ApiProperty({
    description: 'Target gender',
    enum: ['Unisex', 'Male', 'Female'],
    required: false,
  })
  @IsOptional()
  @ValidateIf((o: unknown) => {
    const obj = o as { targetGender?: string };
    return obj.targetGender !== '' && obj.targetGender !== null;
  })
  @IsEnum(['Unisex', 'Male', 'Female'])
  targetGender?: string;

  @ApiProperty({
    description: 'Available stock/inventory quantity for this variant',
    example: 100,
    minimum: 0,
    required: false,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  quantity?: number;

  @ApiProperty({
    description: 'EAN/UPC barcode (8-13 digits)',
    example: '1234567890123',
    required: false,
  })
  @IsOptional()
  @ValidateIf((o: unknown) => {
    const obj = o as { eanUpc?: string };
    return obj.eanUpc !== '' && obj.eanUpc !== null;
  })
  @IsString()
  @MinLength(8)
  @MaxLength(13)
  eanUpc?: string;

  @ApiProperty({
    description: 'Variant-specific description',
    example: 'Extra small white cotton shirt with striped pattern',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MaxLength(1000)
  description?: string;

  @ApiProperty({
    description: 'Variant-specific media URLs',
    example: ['https://media.aavak.com/variants/xs-white-1.jpg'],
    required: false,
  })
  @IsArray()
  @IsOptional()
  @IsString({ each: true })
  mediaUrls?: string[];
}

export class BulkUpdateVariantDetailsDto {
  @ApiProperty({
    description: 'Array of variant details to update',
    type: [UpdateVariantDetailItemDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateVariantDetailItemDto)
  variants: UpdateVariantDetailItemDto[];
}
