import {
  IsString,
  IsNotEmpty,
  IsUUID,
  IsBoolean,
  IsOptional,
  MinLength,
  MaxLength,
  ValidateIf,
  IsArray,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { CategoryInfo } from '../entities/product.entity';

export class CreateProductDto {
  @ApiProperty({
    description: 'Product name',
    example: 'Samsung Galaxy S24 Ultra',
    minLength: 3,
    maxLength: 500,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(500)
  name: string;

  @ApiProperty({
    description: 'External product SKU (vendor SKU)',
    example: 'VENDOR-SKU-001',
    maxLength: 100,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @MaxLength(100)
  externalSku: string;

  @ApiProperty({
    description: 'Does this product have variants?',
    example: true,
  })
  @IsBoolean()
  hasVariants: boolean;

  @ApiProperty({
    description: 'Does this product have a brand?',
    example: true,
  })
  @IsBoolean()
  hasBrand: boolean;

  @ApiProperty({
    description: 'Brand name (required if hasBrand is true)',
    example: 'Samsung',
    required: false,
    maxLength: 100,
  })
  @ValidateIf((o: CreateProductDto) => o.hasBrand === true)
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(100)
  brandName?: string;

  @ApiProperty({
    description: 'Brand logo URL (optional)',
    example: 'https://s3.amazonaws.com/aavak/brands/samsung-logo.png',
    required: false,
  })
  @IsOptional()
  @IsString()
  brandLogo?: string;

  @ApiProperty({
    description: 'Full category hierarchy (from root to selected category)',
    type: 'array',
    example: [
      { id: 'uuid-1', name: 'Electronics' },
      { id: 'uuid-2', name: 'Smartphones' },
      { id: 'uuid-3', name: 'Samsung' },
    ],
    required: true,
  })
  @IsArray()
  @IsNotEmpty()
  categories: CategoryInfo[];

  @ApiProperty({
    description: 'Brand ID (optional, if vendor has registered brand)',
    example: 'brand-uuid-123',
    required: false,
  })
  @ValidateIf((o: CreateProductDto) => o.hasBrand === true)
  @IsUUID()
  @IsOptional()
  brandId?: string;
}
