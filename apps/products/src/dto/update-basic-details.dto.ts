import {
  IsString,
  IsArray,
  IsOptional,
  IsBoolean,
  IsEnum,
  MaxLength,
  IsInt,
  Min,
  ValidateNested,
  IsNotEmpty,
  MinLength,
  ArrayMaxSize,
  IsUrl,
  Matches,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { CustomFieldGroupDto } from './custom-field-group.dto';
import { BasicDetailsVariantDto } from './basic-details-variant.dto';

export class UpdateBasicDetailsDto {
  @ApiProperty({
    description: 'Product description',
    example: 'Premium smartphone with advanced features...',
    minLength: 10,
    maxLength: 5000,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(10)
  @MaxLength(5000)
  description: string;

  @ApiProperty({
    description: 'Product bullet points (max 10)',
    example: [
      '6.8 inch Dynamic AMOLED display',
      '200MP main camera with AI enhancement',
      '5000mAh battery with 45W fast charging',
    ],
    required: false,
    maxItems: 10,
  })
  @IsArray()
  @IsOptional()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MinLength(5, { each: true })
  @MaxLength(200, { each: true })
  bulletPoints?: string[];

  @ApiProperty({
    description: 'Media URLs (images/videos from media service)',
    example: [
      'https://media.aavak.com/products/abc123/image1.jpg',
      'https://media.aavak.com/products/abc123/video1.mp4',
    ],
    required: false,
  })
  @IsArray()
  @IsOptional()
  @IsUrl({}, { each: true })
  mediaUrls?: string[];

  @ApiProperty({
    description: 'Model number',
    example: 'SM-S928B',
    required: false,
    maxLength: 100,
  })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  modelNumber?: string;

  @ApiProperty({
    description: 'Model name',
    example: 'Galaxy S24 Ultra',
    required: false,
    maxLength: 200,
  })
  @IsString()
  @IsOptional()
  @MaxLength(200)
  modelName?: string;

  @ApiProperty({
    description: 'Is the product fragile?',
    example: false,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  isFragile?: boolean;

  @ApiProperty({
    description: 'Manufacturer name',
    example: 'Samsung Electronics',
    required: false,
    maxLength: 200,
  })
  @IsString()
  @IsOptional()
  @MaxLength(200)
  manufacturerName?: string;

  @ApiProperty({
    description: 'Packer details (name, address)',
    example: 'Samsung India Electronics Pvt Ltd, Noida, UP',
    required: false,
    maxLength: 500,
  })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  packerDetails?: string;

  @ApiProperty({
    description: 'Importer details (name, address)',
    example: 'Samsung India Electronics Pvt Ltd, Noida, UP',
    required: false,
    maxLength: 500,
  })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  importerDetails?: string;

  @ApiProperty({
    description: 'Product tags (1-20 tags)',
    example: ['smartphone', '5G', 'flagship', 'android'],
    required: false,
    maxItems: 20,
  })
  @IsArray()
  @IsOptional()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MinLength(2, { each: true })
  @MaxLength(50, { each: true })
  tags?: string[];

  @ApiProperty({
    description: 'HSN Code (4-8 digits)',
    example: '85171200',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{4,8}$/, {
    message: 'HSN Code must be 4-8 digits',
  })
  hsnCode: string;

  @ApiProperty({
    description: 'GST rate percentage',
    enum: [0, 5, 12, 18, 28],
    example: 18,
    required: false,
  })
  @IsEnum([0, 5, 12, 18, 28])
  @IsOptional()
  gstRate?: number;

  @ApiProperty({
    description: 'CESS code (if applicable)',
    example: 'CESS001',
    required: false,
    maxLength: 50,
  })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  cessCode?: string;

  // ===== Variant Data (for hasVariants=false products) =====
  // For products without variants, provide a single-item array
  // This ensures consistent request/response structure

  @ApiProperty({
    description:
      'Variant data for products without variants. Provide single-item array. Auto-creates/updates default variant.',
    type: [BasicDetailsVariantDto],
    required: false,
    example: [
      {
        sellerSku: 'VENDOR-SKU-001',
        targetAge: '20-59',
        targetGender: 'Unisex',
        quantity: 100,
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BasicDetailsVariantDto)
  variants?: BasicDetailsVariantDto[];

  @ApiProperty({
    description:
      'Category-specific custom fields (grouped by category requirements)',
    type: [CustomFieldGroupDto],
    required: false,
    example: [
      {
        groupName: 'Fabric Details',
        fields: {
          'Fabric Material': '100% Cotton',
          GSM: '180',
          'Thread Count': '200',
        },
      },
      {
        groupName: 'Care Instructions',
        fields: {
          'Wash Type': 'Machine Wash',
          'Iron Temperature': 'Medium',
        },
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CustomFieldGroupDto)
  customFields?: CustomFieldGroupDto[];
}
