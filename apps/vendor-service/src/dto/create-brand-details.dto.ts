import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum NatureOfBusiness {
  BRAND_OWNER = 'brandowner',
  MANUFACTURER = 'manufacturer',
  IMPORTER = 'importer',
}

export class CreateBrandDetailsDto {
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
    example: ['uuid-string-here', 'uuid-string-here-2'],
    description: 'Brand document IDs from media service (optional)',
  })
  @IsOptional()
  @IsString({ each: true })
  brandDocumentIds?: string[];
}
