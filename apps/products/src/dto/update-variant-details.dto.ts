import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsOptional,
  IsArray,
  IsNumber,
  Matches,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateVariantDetailsDto {
  @ApiProperty({
    description: 'Vendor SKU for this variant',
    example: 'VENDOR-XS-WHITE-001',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  sellerSku: string;

  @ApiProperty({
    description: 'Target age group (e.g., "0-12", "13-19", "Adults", etc.)',
    example: '20-59',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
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
    description: 'EAN or UPC barcode (8-13 digits)',
    example: '1234567890123',
    required: false,
  })
  @IsOptional()
  @ValidateIf((o: unknown) => {
    const obj = o as { eanUpc?: string };
    return obj.eanUpc !== '' && obj.eanUpc !== null;
  })
  @IsString()
  @Matches(/^\d{8,13}$/, { message: 'EAN/UPC must be 8-13 digits' })
  eanUpc?: string;

  @ApiProperty({
    description: 'Variant-specific description',
    example: 'Extra small white cotton shirt with striped pattern',
    required: false,
  })
  @IsString()
  @MaxLength(1000)
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'Variant-specific media URLs',
    type: [String],
    example: ['https://media.aavak.com/variants/xs-white-1.jpg'],
    required: false,
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  mediaUrls?: string[];
}
