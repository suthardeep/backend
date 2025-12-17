import {
    IsString,
    IsNotEmpty,
    IsArray,
    IsOptional,
    IsBoolean,
    IsNumber,
    IsEnum,
    MinLength,
    MaxLength,
    ArrayMaxSize,
    IsUrl,
    Matches,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum GstTaxSlab {
    GST_0 = 0,
    GST_5 = 5,
    GST_12 = 12,
    GST_18 = 18,
    GST_28 = 28,
}

export class UpdateBasicDetailsDto {
    @ApiProperty({
        description: 'Product description',
        example: 'Premium smartphone with advanced features...',
        minLength: 50,
        maxLength: 5000,
    })
    @IsString()
    @IsNotEmpty()
    @MinLength(50)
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
        description: 'GST Tax Slab (%)',
        example: 18,
        enum: GstTaxSlab,
    })
    @IsEnum(GstTaxSlab)
    @IsNotEmpty()
    gstRate: GstTaxSlab;

    @ApiProperty({
        description: 'CESS Code',
        example: '',
        required: false,
        maxLength: 50,
    })
    @IsString()
    @IsOptional()
    @MaxLength(50)
    cessCode?: string;
}
