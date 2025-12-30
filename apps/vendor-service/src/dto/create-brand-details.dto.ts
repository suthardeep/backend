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

export class BrandDocumentItemDto {
  @ApiProperty({ example: 'FSSAI License' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'https://bucket.s3.amazonaws.com/doc.pdf' })
  @IsString()
  url: string;
}

export class BrandDocumentGroupDto {
  @ApiProperty({
    example: 'Certificates',
    description: 'Document group name from category config',
  })
  @IsString()
  groupName: string;

  @ApiProperty({
    type: [BrandDocumentItemDto],
    description: 'List of documents in this group',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BrandDocumentItemDto)
  documents: BrandDocumentItemDto[];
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
    type: [BrandDocumentGroupDto],
    description: 'Grouped brand documents (matches category config structure)',
    example: [
      {
        groupName: 'Certificates',
        documents: [
          {
            name: 'FSSAI License',
            url: 'https://bucket.s3.amazonaws.com/certificates/fssai.pdf',
          },
          {
            name: 'ISO Certificate',
            url: 'https://bucket.s3.amazonaws.com/certificates/iso.pdf',
          },
        ],
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BrandDocumentGroupDto)
  brandDocuments?: BrandDocumentGroupDto[];

  @ApiProperty({
    required: false,
    example: 'https://bucket.s3.amazonaws.com/brand-logos/logo.png',
    description: 'Brand logo S3 URL (optional)',
  })
  @IsOptional()
  @IsString()
  brandLogo?: string;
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
