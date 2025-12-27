import { ApiProperty } from '@nestjs/swagger';

export class BrandListItemDto {
  @ApiProperty({
    description: 'Brand ID (internal reference)',
    example: 'brand-uuid-123',
  })
  id: string;

  @ApiProperty({
    description: 'Brand name',
    example: 'Samsung',
  })
  brandName: string;

  @ApiProperty({
    description: 'Brand logo URL',
    example: 'https://s3.amazonaws.com/aavak/brands/samsung-logo.png',
    required: false,
  })
  brandLogo?: string;

  @ApiProperty({
    description: 'Selected category IDs for this brand',
    example: ['cat-uuid-1', 'cat-uuid-2'],
  })
  selectedCategoryIds: string[];
}

export class MyBrandsResponseDto {
  @ApiProperty({
    description: 'List of vendor brands',
    type: [BrandListItemDto],
  })
  brands: BrandListItemDto[];

  @ApiProperty({
    description: 'Total number of brands',
    example: 3,
  })
  totalBrands: number;
}
