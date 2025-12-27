import {
  IsString,
  IsOptional,
  IsEnum,
  ValidateNested,
  IsArray,
  ArrayMinSize,
  IsUUID,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export enum NatureOfBusiness {
  BRAND_OWNER = 'brandowner',
  MANUFACTURER = 'manufacturer',
  IMPORTER = 'importer',
}

export class BrandDocumentDto {
  @ApiProperty({ example: 'FSSAI' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'https://bucket.s3.amazonaws.com/doc.pdf' })
  @IsString()
  url: string;
}

export class BrandDetailObject {
  @ApiProperty({ example: 'My Brand' })
  @IsString()
  brandName: string;

  @ApiProperty({
    enum: NatureOfBusiness,
    example: NatureOfBusiness.BRAND_OWNER,
    description: 'Nature of business',
  })
  @IsEnum(NatureOfBusiness)
  natureOfBusiness: NatureOfBusiness;

  @ApiProperty({ example: ['550e8400-e29b-41d4-a716-446655440000'] })
  @IsArray()
  @IsUUID('4', { each: true })
  selectedCategoryIds: string[];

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
    example: [
      'https://bucket.s3.amazonaws.com/vendor-documents/brand-doc1.pdf',
    ],
    description: 'Legacy: Brand document S3 URLs',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  brandDocuments?: string[];

  @ApiProperty({
    required: false,
    type: [BrandDocumentDto],
    description: 'Labeled brand documents',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BrandDocumentDto)
  documents?: BrandDocumentDto[];

  @ApiProperty({
    required: false,
    example: ['uuid-1', 'uuid-2'],
    description: 'Brand document media IDs for audit trail (optional)',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  brandDocumentIds?: string[];

  @ApiProperty({
    required: false,
    example: 'https://bucket.s3.amazonaws.com/brand-logos/logo.png',
    description: 'Brand logo S3 URL (optional)',
  })
  @IsOptional()
  @IsString()
  brandLogo?: string;

  @ApiProperty({
    required: false,
    example: 'uuid-logo-123',
    description: 'Brand logo media ID for audit trail (optional)',
  })
  @IsOptional()
  @IsString()
  brandLogoId?: string;
}

export class CreateBrandDetailsDto {
  @ApiProperty({
    type: [BrandDetailObject],
    description: 'Array of brand details (minimum 1 brand required)',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => BrandDetailObject)
  brands: BrandDetailObject[];
}
