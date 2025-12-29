import { ApiProperty } from '@nestjs/swagger';

export class CartItemResponseDto {
  @ApiProperty({ example: 'cart-item-uuid' })
  id: string;

  @ApiProperty({ example: 'product-uuid' })
  productId: string;

  @ApiProperty({ example: 'variant-uuid', nullable: true })
  variantId?: string;

  @ApiProperty({ example: 'vendor-uuid' })
  vendorId: string;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiProperty({ example: 1299.99 })
  price: number; // Current price from product service

  @ApiProperty({ example: 1199.99 })
  priceSnapshot: number; // Price when added to cart

  @ApiProperty({ example: 2599.98 })
  subtotal: number; // price * quantity

  @ApiProperty({ example: 'iPhone 14 Pro' })
  productName: string;

  @ApiProperty({ example: 'https://example.com/image.jpg', nullable: true })
  productImage?: string;

  @ApiProperty({ example: true })
  inStock: boolean;

  @ApiProperty({ example: '2025-12-27T10:00:00.000Z' })
  createdAt: Date;
}

export class VendorGroupDto {
  @ApiProperty({ example: 'vendor-uuid' })
  vendorId: string;

  @ApiProperty({ example: 'ABC Electronics' })
  vendorName: string;

  @ApiProperty({ type: [CartItemResponseDto] })
  items: CartItemResponseDto[];

  @ApiProperty({ example: 5999.95 })
  subtotal: number;
}

export class CartResponseDto {
  @ApiProperty({ example: 'cart-uuid' })
  id: string;

  @ApiProperty({ example: 'user-uuid', nullable: true })
  userId?: string;

  @ApiProperty({ type: [VendorGroupDto] })
  vendors: VendorGroupDto[];

  @ApiProperty({ example: 10 })
  totalItems: number;

  @ApiProperty({ example: 15999.85 })
  totalAmount: number;

  @ApiProperty({ example: '2025-12-27T10:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2025-12-27T12:00:00.000Z' })
  updatedAt: Date;
}
