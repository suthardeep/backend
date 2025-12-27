import { ApiProperty } from '@nestjs/swagger';

export class ProductListItemDto {
  @ApiProperty({ description: 'Product ID' })
  id: string;

  @ApiProperty({ description: 'Product name' })
  name: string;

  @ApiProperty({ description: 'External SKU (vendor SKU)' })
  externalSku: string;

  @ApiProperty({ description: 'First variant Aavak SKU', required: false })
  aavakSku?: string;

  @ApiProperty({ description: 'First product image', required: false })
  productImage?: string;

  @ApiProperty({
    description: 'Pricing range',
    example: { minPrice: 999, maxPrice: 1299 },
  })
  pricing: {
    minPrice: number | null;
    maxPrice: number | null;
  };

  @ApiProperty({ description: 'Vendor business name', required: false })
  vendorName?: string;

  @ApiProperty({ description: 'Vendor ID' })
  vendorId: string;

  @ApiProperty({ description: 'Product status' })
  status: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: Date;
}
