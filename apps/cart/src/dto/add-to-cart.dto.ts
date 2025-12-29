import { IsString, IsInt, Min, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AddToCartDto {
  @ApiProperty({ example: 'product-uuid-123' })
  @IsString()
  productId: string;

  @ApiPropertyOptional({ example: 'variant-uuid-456' })
  @IsOptional()
  @IsString()
  variantId?: string;

  @ApiProperty({ example: 2, minimum: 1 })
  @IsInt()
  @Min(1)
  quantity: number;

  @ApiPropertyOptional({ example: 'session-abc123' })
  @IsOptional()
  @IsString()
  sessionId?: string; // For guest users
}
