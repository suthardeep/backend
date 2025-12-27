import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  Request,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { AdminGuard } from '../../../../common/src/guards/admin.guard';
import { TransformInterceptor } from '../../../../common/src/interceptors/transform.interceptor';
import { ProductService } from '../services/product.service';
import { ApproveProductDto } from '../dto/approve-product.dto';
import { RejectProductDto } from '../dto/reject-product.dto';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';
import { ProductStatus } from '../../../../common/src/enums/product-status.enum';
import { PricingHistory } from '../entities/pricing-history.entity';

/**
 * Admin endpoints for product management
 * Protected by AdminGuard - only accessible by admin users
 */
@ApiTags('Admin - Products')
@ApiBearerAuth('bearerAuth')
@Controller('admin/products')
@UseGuards(JwtAuthGuard, AdminGuard)
@UseInterceptors(TransformInterceptor)
export class ProductAdminController {
  constructor(private readonly productService: ProductService) {}

  @Get()
  @ApiOperation({
    summary: 'List all products (Admin only)',
    description: 'Get paginated list of products with search and filters',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search by product name, SKU, vendor name',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filter by status',
    enum: [
      ProductStatus.DRAFT,
      ProductStatus.UNDER_REVIEW,
      ProductStatus.APPROVED,
      ProductStatus.ACTIVE,
      ProductStatus.INACTIVE,
    ],
  })
  @ApiQuery({
    name: 'categoryId',
    required: false,
    description: 'Filter by category ID',
  })
  @ApiQuery({
    name: 'dateFrom',
    required: false,
    description: 'Filter by creation date from (ISO format)',
  })
  @ApiQuery({
    name: 'dateTo',
    required: false,
    description: 'Filter by creation date to (ISO format)',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (default: 1)',
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    description: 'Items per page (default: 20, max: 100)',
  })
  @ApiResponse({
    status: 200,
    description: 'Product list retrieved successfully',
  })
  async listProducts(
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('categoryId') categoryId?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
  ) {
    const result = await this.productService.listProductsForAdmin({
      search,
      status,
      categoryId,
      dateFrom,
      dateTo,
      page,
      pageSize,
    });

    return result;
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get product details (Admin only)',
    description: 'Get detailed product information with vendor and variants',
  })
  @ApiResponse({
    status: 200,
    description: 'Product details retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async getProductDetails(@Param('id', ParseUUIDPipe) id: string) {
    const result = await this.productService.getProductDetailsForAdmin(id);

    return result;
  }

  @Patch(':id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Approve product (Admin only)',
    description: 'Approve submitted product',
  })
  @ApiResponse({ status: 200, description: 'Product approved successfully' })
  @ApiResponse({
    status: 400,
    description: 'Invalid status or validation failed',
  })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async approveProduct(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ApproveProductDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const adminId = req.user.sub;
    const result = await this.productService.approveProduct(
      id,
      adminId,
      dto.adminNotes,
    );

    return result;
  }

  @Patch(':id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reject product (Admin only)',
    description: 'Reject submitted product with reason',
  })
  @ApiResponse({ status: 200, description: 'Product rejected successfully' })
  @ApiResponse({ status: 400, description: 'Invalid status' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async rejectProduct(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectProductDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const adminId = req.user.sub;
    const result = await this.productService.rejectProduct(
      id,
      adminId,
      dto.rejectionReason,
      dto.rejectedFields,
    );

    return result;
  }

  @Patch(':id/activate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Activate product (Admin only)',
    description: 'Make approved product active/live',
  })
  @ApiResponse({ status: 200, description: 'Product activated successfully' })
  @ApiResponse({ status: 400, description: 'Product not approved' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async activateProduct(@Param('id', ParseUUIDPipe) id: string) {
    const result = await this.productService.activateProduct(id);

    return result;
  }

  @Patch(':id/deactivate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Deactivate product (Admin only)',
    description: 'Make product inactive (hide from marketplace)',
  })
  @ApiResponse({ status: 200, description: 'Product deactivated successfully' })
  @ApiResponse({ status: 400, description: 'Product not active' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async deactivateProduct(@Param('id', ParseUUIDPipe) id: string) {
    const result = await this.productService.deactivateProduct(id);

    return result;
  }

  @Get('variants/:variantId/pricing-history')
  @ApiOperation({
    summary: 'Get pricing history for a variant (Admin only)',
    description: 'Retrieve all pricing changes for a specific variant',
  })
  @ApiResponse({
    status: 200,
    description: 'Pricing history retrieved successfully',
    type: [PricingHistory],
  })
  @ApiResponse({ status: 404, description: 'Variant not found' })
  async getVariantPricingHistory(
    @Param('variantId', ParseUUIDPipe) variantId: string,
  ): Promise<PricingHistory[]> {
    return this.productService.getVariantPricingHistory(variantId);
  }
}
