import {
    IsString,
    IsNotEmpty,
    IsUUID,
    IsBoolean,
    IsOptional,
    MinLength,
    MaxLength,
    ValidateIf,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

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
        description: 'Category ID (final selected category)',
        example: 'uuid-of-category',
    })
    @IsUUID()
    @IsNotEmpty()
    categoryId: string;

    @ApiProperty({
        description: 'External product SKU (vendor SKU)',
        example: 'VENDOR-SKU-001',
        maxLength: 100,
    })
    @IsString()
    @IsNotEmpty()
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
    @ValidateIf((o) => o.hasBrand === true)
    @IsString()
    @IsNotEmpty()
    @MinLength(2)
    @MaxLength(100)
    brandName?: string;
}
