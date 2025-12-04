import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum BrandOwnerType {
  BRAND_OWNER = 'brandowner',
  MANUFACTURER = 'manufacturer',
  IMPORTER = 'importer',
}

export class CreateBrandDetailsDto {
  @ApiProperty({ example: 'My Brand' })
  @IsString()
  brandName: string;

  @ApiProperty({ example: 'Electronics' })
  @IsString()
  natureOfBusiness: string;

  @ApiProperty({
    enum: BrandOwnerType,
    example: BrandOwnerType.BRAND_OWNER,
    description: 'Type of brand ownership',
  })
  @IsEnum(BrandOwnerType)
  brandOwnerType: BrandOwnerType;

  @ApiProperty({ example: 'Electronics & Gadgets' })
  @IsString()
  selectedCategory: string;

  @ApiProperty({ required: false, example: 'https://mybrand.com' })
  @IsOptional()
  @IsString()
  website?: string;

  @ApiProperty({ required: false, example: '@mybrand_official' })
  @IsOptional()
  @IsString()
  socialMedia?: string;

  @ApiProperty({
    required: false,
    example: 'uuid-string-here',
    description: 'Brand document ID from media service (optional)',
  })
  @IsOptional()
  @IsString()
  brandDocumentId?: string;
}
