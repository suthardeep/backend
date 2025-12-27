import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PublicProductService } from '../services/public-product.service';
import { PublicProductListQueryDto } from '../dto/public-product-list-query.dto';

@Controller('products/public')
@ApiTags('Public Products')
export class PublicProductController {
  constructor(private readonly publicProductService: PublicProductService) {}

  @Get('list')
  @ApiOperation({
    summary: 'Get public product listing (CMS-compatible)',
    description:
      'Returns paginated product list with filters for CMS sections, category pages, search results',
  })
  @ApiResponse({
    status: 200,
    description: 'Product list retrieved successfully',
  })
  async getProductList(@Query() query: PublicProductListQueryDto) {
    return this.publicProductService.getProductList(query);
  }

  @Get('details/:id')
  @ApiOperation({
    summary: 'Get product details with variants',
    description: 'Returns full product information including all variants',
  })
  @ApiResponse({
    status: 200,
    description: 'Product details retrieved successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Product not found',
  })
  async getProductDetails(@Param('id') id: string) {
    return this.publicProductService.getProductDetails(id);
  }

  @Get(':productId/reviews')
  @ApiOperation({
    summary: 'Get product reviews',
    description: 'Returns paginated product reviews with rating distribution',
  })
  @ApiResponse({
    status: 200,
    description: 'Reviews retrieved successfully',
  })
  async getProductReviews(
    @Param('productId') productId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('rating') rating?: number,
    @Query('verified') verified?: boolean,
    @Query('sortBy') sortBy?: string,
  ) {
    return this.publicProductService.getProductReviews(productId, {
      page: page || 1,
      limit: Math.min(limit || 10, 50),
      rating,
      verified,
      sortBy: sortBy || 'newest',
    });
  }
}
