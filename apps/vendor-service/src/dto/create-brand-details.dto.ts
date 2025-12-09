import {
  IsString,
  IsOptional,
  IsEnum,
  ValidateNested,
  IsArray,
  ArrayMinSize,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export enum NatureOfBusiness {
  BRAND_OWNER = 'brandowner',
  MANUFACTURER = 'manufacturer',
  IMPORTER = 'importer',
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

  @ApiProperty({ example: ['Electronics & Gadgets', 'Home & Kitchen'] })
  @IsArray()
  @IsString({ each: true })
  selectedCategories: string[];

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
      'https://bucket.s3.amazonaws.com/vendor-documents/brand-doc2.pdf',
    ],
    description: 'Brand document S3 URLs (optional)',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  brandDocuments?: string[];

  @ApiProperty({
    required: false,
    example: ['uuid-1', 'uuid-2'],
    description: 'Brand document media IDs for audit trail (optional)',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  brandDocumentIds?: string[];
}

export class CreateBrandDetailsDto {
  @ApiProperty({
    type: [BrandDetailObject],
    description: 'Array of brand details (minimum 1 brand required)',
    example: [
      {
        brandName: 'My Brand',
        natureOfBusiness: 'brandowner',
        selectedCategories: ['Electronics & Gadgets'],
        website: 'https://mybrand.com',
        socialMedia: '@mybrand_official',
        brandDocuments: [
          'https://bucket.s3.amazonaws.com/vendor-documents/doc1.pdf',
          'https://bucket.s3.amazonaws.com/vendor-documents/doc2.pdf',
        ],
        brandDocumentIds: ['uuid-1', 'uuid-2'],
      },
    ],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => BrandDetailObject)
  brands: BrandDetailObject[];
}
