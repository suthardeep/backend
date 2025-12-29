import {
  Controller,
  Post,
  Patch,
  Get,
  Param,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  Request,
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
import { JwtAuthGuard, RolesGuard, Roles } from '../../../../common/src';
import { TransformInterceptor } from '../../../../common/src/interceptors/transform.interceptor';
import { ProductService } from '../services/product.service';
import { CreateProductDto } from '../dto/create-product.dto';
import { UpdateBasicDetailsDto } from '../dto/update-basic-details.dto';
import { CreateVariantsDto } from '../dto/create-variants.dto';
import { UpdateVariantPricingDto } from '../dto/update-variant-pricing.dto';
import { CalculatePricingDto } from '../dto/calculate-pricing.dto';
import { BulkUpdateVariantDetailsDto } from '../dto/bulk-update-variant-details.dto';
import { SubmitProductDto } from '../dto/submit-product.dto';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';

/**
 * Product endpoints (accessible by both vendors and admins)
 */
@ApiTags('Products')
@ApiBearerAuth('bearerAuth')
@Controller('products')
@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(TransformInterceptor)
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Post('draft')
  @Roles('vendor', 'admin')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create product draft (Step 1)',
    description: 'Create a new product in draft status (vendor or admin)',
  })
  @ApiResponse({
    status: 201,
    description: 'Product created successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input data',
  })
  @ApiResponse({
    status: 409,
    description: 'Product with this SKU already exists',
  })
  async createProductDraft(
    @Body() dto: CreateProductDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user.sub;
    const userType = req.user.type as 'vendor' | 'admin';

    const product = await this.productService.createProduct(
      dto,
      userId,
      userType,
    );

    return {
      ...product,
      message: 'Product draft created successfully',
    };
  }

  @Patch(':id/basic-details')
  @Roles('vendor', 'admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update basic details (Step 2)',
    description:
      'Update product description, media, manufacturer details, and tax info. For single-variant products (hasVariants=false), automatically creates/updates a default variant and returns it in the response.',
  })
  @ApiResponse({
    status: 200,
    description:
      'Basic details updated successfully. Returns product with variants array for single-variant products.',
  })
  @ApiResponse({
    status: 404,
    description: 'Product not found',
  })
  async updateBasicDetails(
    @Param('id') id: string,
    @Body() dto: UpdateBasicDetailsDto,
  ) {
    const product = await this.productService.updateBasicDetails(id, dto);

    return {
      ...product,
      message: 'Basic details updated successfully',
    };
  }

  // Specific routes MUST come before parameterized routes
  @Get('my-products')
  @Roles('vendor', 'admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get my products',
    description:
      'Get all products created by the authenticated user (vendor or admin). User ID is automatically resolved from JWT token.',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search by product name or SKU',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['draft', 'active', 'inactive', 'under_review'],
    description: 'Filter by product status',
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
    description: 'Products retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              name: { type: 'string' },
              sku: { type: 'string' },
              status: { type: 'string' },
              categoryId: { type: 'string', format: 'uuid' },
              brandName: { type: 'string' },
              createdAt: { type: 'string', format: 'date-time' },
            },
          },
        },
        meta: {
          type: 'object',
          properties: {
            currentPage: { type: 'number' },
            pageSize: { type: 'number' },
            totalPages: { type: 'number' },
            totalRows: { type: 'number' },
          },
        },
      },
    },
  })
  async getMyProducts(
    @Request() req: AuthenticatedRequest,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
  ) {
    const userId = req.user.sub;
    const userType = req.user.type as 'vendor' | 'admin';

    const result = await this.productService.getMyProducts({
      userId,
      userType,
      search,
      status,
      page,
      pageSize,
    });

    return result;
  }

  @Get(':id')
  @Roles('vendor', 'admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get product by ID',
    description:
      'Get detailed product information by ID. Returns targetAge, targetGender, and quantity at product level (from basic details). Only the product owner (vendor/admin) can view the product.',
  })
  @ApiResponse({
    status: 200,
    description: 'Product retrieved successfully',
    schema: {
      examples: {
        singleVariant: {
          summary: 'Single variant product (hasVariants=false)',
          value: {
            id: '550e8400-e29b-41d4-a716-446655440000',
            name: 'Premium Cotton T-Shirt',
            externalSku: 'VENDOR-SKU-001',
            categoryId: '660e8400-e29b-41d4-a716-446655440002',
            status: 'draft',
            hasVariants: false,
            targetAge: '18-35',
            targetGender: 'Unisex',
            quantity: 100,
            variants: [
              {
                id: '770e8400-e29b-41d4-a716-446655440003',
                aavakSku: 'AAVAK-PROD-001-VAR-001',
                sellerSku: 'SELLER-SKU-001',
                targetAge: '18-35',
                targetGender: 'Unisex',
                quantity: 100,
                mrp: 99900,
                sellingPrice: 79900,
              },
            ],
          },
        },
        multiVariant: {
          summary: 'Multi-variant product (hasVariants=true)',
          value: {
            id: '550e8400-e29b-41d4-a716-446655440000',
            name: 'Premium Cotton T-Shirt',
            externalSku: 'VENDOR-SKU-001',
            categoryId: '660e8400-e29b-41d4-a716-446655440002',
            status: 'draft',
            hasVariants: true,
            targetAge: '18-35',
            targetGender: 'Unisex',
            quantity: 200,
            variants: [
              {
                id: '770e8400-e29b-41d4-a716-446655440003',
                aavakSku: 'AAVAK-PROD-001-VAR-001',
                sellerSku: 'SELLER-SKU-001',
                attributes: { size: 'M', color: 'Black' },
                targetAge: '18-35',
                targetGender: 'Unisex',
                quantity: 100,
                mrp: 99900,
                sellingPrice: 79900,
              },
            ],
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Product not found',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - You do not have access to this product',
  })
  async getProductById(
    @Param('id') id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user.sub;
    const result = await this.productService.getProductById(id, userId);

    return {
      ...result,
      variants: result.variants.map((v) => ({
        id: v.id,
        aavakSku: v.aavakSku,
        sellerSku: v.sellerSku,
        attributes:
          v.attributes &&
          typeof v.attributes === 'object' &&
          !Array.isArray(v.attributes)
            ? v.attributes
            : {},
        targetAge: v.targetAge,
        targetGender: v.targetGender,
        quantity: v.quantity,
        mrp: v.mrp,
        sellingPrice: v.sellingPrice,
        aavakCoinsPrice: v.aavakCoinsPrice,
        eanUpc: v.eanUpc,
        description: v.description,
        mediaUrls: v.mediaUrls,
        deliveryCharges: v.deliveryCharges,
        localCost: v.deliveryCharges?.local?.cost || 0,
        regionalCost: v.deliveryCharges?.regional?.cost || 0,
        nationalCost: v.deliveryCharges?.national?.cost || 0,
        dimensions: v.dimensions,
        isActive: v.isActive,
        createdAt: v.createdAt,
        updatedAt: v.updatedAt,
      })),
    };
  }

  @Post(':id/submit')
  @Roles('vendor', 'admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Submit product for verification',
    description:
      'Submit product for admin review. Validates that all required steps are complete.',
  })
  @ApiResponse({
    status: 200,
    description: 'Product submitted successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Product incomplete or validation failed',
  })
  @ApiResponse({
    status: 404,
    description: 'Product not found',
  })
  async submitForVerification(
    @Param('id') id: string,
    @Body() dto: SubmitProductDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user.sub;
    const product = await this.productService.submitForVerification(id, userId);

    return {
      ...product,
      message: 'Product submitted for verification successfully',
    };
  }

  @Post(':id/variants')
  @Roles('vendor', 'admin')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create product variants (Step 3)',
    description:
      'Create variant combinations with dynamic attributes. Attributes are completely flexible and category-specific. Each variant represents a unique combination of attributes (e.g., size+color, storage+ram, weight+packaging).',
  })
  @ApiResponse({
    status: 201,
    description: 'Variants created successfully',
    schema: {
      example: {
        productId: '550e8400-e29b-41d4-a716-446655440000',
        variants: [
          {
            id: '660e8400-e29b-41d4-a716-446655440001',
            aavakSku: 'AAVAK-PROD-001-VAR-001',
            attributes: {
              size: 'M',
              color: 'Black',
              material: 'Cotton',
            },
          },
        ],
        message: 'Variants created successfully',
      },
    },
  })
  async createVariants(
    @Param('id') id: string,
    @Body() dto: CreateVariantsDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user.sub;
    const variants = await this.productService.createVariants(id, dto, userId);

    return {
      productId: id,
      variants: variants.map((v) => {
        const attributes =
          v.attributes &&
          typeof v.attributes === 'object' &&
          !Array.isArray(v.attributes)
            ? v.attributes
            : {};
        return {
          id: v.id,
          aavakSku: v.aavakSku,
          ...attributes,
        };
      }),
      message: 'Variants created successfully',
    };
  }

  @Get(':id/variants')
  @Roles('vendor', 'admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get product variants with complete data',
    description:
      'Get all variants for a specific product with complete metadata, pricing, inventory, and calculated pricing',
  })
  @ApiResponse({
    status: 200,
    description: 'Variants retrieved successfully',
    schema: {
      example: {
        productId: '550e8400-e29b-41d4-a716-446655440000',
        productName: 'Premium Cotton T-Shirt',
        variants: [
          {
            id: '660e8400-e29b-41d4-a716-446655440001',
            aavakSku: 'AAVAK-PROD-001-VAR-001',
            sellerSku: 'SELLER-SKU-001',
            attributes: { size: 'M', color: 'Black' },
            targetAge: '18-35',
            targetGender: 'Unisex',
            quantity: 100,
            eanUpc: '1234567890123',
            description: 'Medium size black t-shirt',
            mediaUrls: ['https://example.com/image1.jpg'],
            mrp: 99900,
            sellingPrice: 79900,
            aavakCoinsPrice: 500,
            deliveryCharges: {
              local: { unitDelivered: 1, cost: 5000 },
              regional: { unitDelivered: 1, cost: 10000 },
              national: { unitDelivered: 1, cost: 15000 },
            },
            dimensions: {
              weight: 0.2,
              length: 30,
              width: 25,
              height: 2,
            },
            calculatedPricing: {
              onLocal: 94900,
              onRegional: 89900,
              onNational: 84900,
              userGets: 500,
            },
            isActive: true,
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-01T00:00:00.000Z',
          },
        ],
      },
    },
  })
  async getProductVariants(
    @Param('id') id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user.sub;
    const result = await this.productService.getProductWithVariants(id, userId);

    return {
      productId: this.extractProductId(result),
      productName: this.extractProductName(result),
      variants: this.mapVariantsToResponse(result),
    };
  }

  /**
   * Type-safe extractor for product ID from untyped result
   */
  private extractProductId(result: unknown): string {
    const data = result as { id?: string };
    return data.id || '';
  }

  /**
   * Type-safe extractor for product name from untyped result
   */
  private extractProductName(result: unknown): string {
    const data = result as { name?: string };
    return data.name || '';
  }

  /**
   * Type-safe mapper for variants array from untyped result
   */
  private mapVariantsToResponse(result: unknown) {
    const data = result as { variants?: Array<Record<string, unknown>> };
    return (data.variants || []).map((v) => this.mapVariantToResponse(v));
  }

  /**
   * Type-safe mapper for individual variant with safe property access
   */
  private mapVariantToResponse(v: Record<string, unknown>) {
    // Safe property access with type casting
    const id = v.id as string | undefined;
    const aavakSku = v.aavakSku as string | undefined;
    const sellerSku = v.sellerSku as string | undefined;
    const targetAge = v.targetAge as string | undefined;
    const targetGender = v.targetGender as string | undefined;
    const quantity = v.quantity as number | undefined;
    const eanUpc = v.eanUpc as string | undefined;
    const description = v.description as string | undefined;
    const mediaUrls = v.mediaUrls as string[] | undefined;
    const mrp = v.mrp as number | undefined;
    const sellingPrice = v.sellingPrice as number | undefined;
    const aavakCoinsPrice = v.aavakCoinsPrice as number | undefined;
    const isActive = v.isActive as boolean | undefined;
    const createdAt = v.createdAt as Date | undefined;
    const updatedAt = v.updatedAt as Date | undefined;
    const dimensions = v.dimensions as Record<string, unknown> | undefined;

    // Safe delivery charges access
    const deliveryCharges = v.deliveryCharges as
      | {
          local?: { cost?: number };
          regional?: { cost?: number };
          national?: { cost?: number };
        }
      | undefined;

    // Safe attributes access
    const attributes =
      v.attributes &&
      typeof v.attributes === 'object' &&
      !Array.isArray(v.attributes)
        ? (v.attributes as Record<string, unknown>)
        : {};

    // Calculate pricing with type-safe access
    const localCost = deliveryCharges?.local?.cost || 0;
    const regionalCost = deliveryCharges?.regional?.cost || 0;
    const nationalCost = deliveryCharges?.national?.cost || 0;

    return {
      id,
      aavakSku,
      sellerSku,
      attributes,
      targetAge,
      targetGender,
      quantity,
      eanUpc,
      description,
      mediaUrls,
      mrp,
      sellingPrice,
      aavakCoinsPrice,
      localCost,
      regionalCost,
      nationalCost,
      deliveryCharges,
      dimensions,
      calculatedPricing: {
        onLocal: mrp && localCost ? mrp - localCost : mrp || 0,
        onRegional: mrp && regionalCost ? mrp - regionalCost : mrp || 0,
        onNational: mrp && nationalCost ? mrp - nationalCost : mrp || 0,
        userGets: aavakCoinsPrice || 0,
      },
      isActive,
      createdAt,
      updatedAt,
    };
  }

  @Patch('variants/details')
  @Roles('vendor', 'admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update variant details (Step 3B)',
    description: 'Update SKU, legal info, and media for one or more variants',
  })
  @ApiResponse({
    status: 200,
    description: 'Variant details updated successfully',
  })
  async updateVariantDetails(
    @Body() dto: BulkUpdateVariantDetailsDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user.sub;
    const result = await this.productService.bulkUpdateVariantDetails(
      dto,
      userId,
    );
    return {
      variantsUpdated: result.variantsUpdated,
      variants: result.variants,
      message: `${result.variantsUpdated} variant(s) updated successfully`,
    };
  }

  @Post('variants/calculate-pricing')
  @Roles('vendor', 'admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Calculate pricing breakdown (Independent Mock Calculator)',
    description:
      'Calculates the settlement price and breakdown table in real-time. Used for the "Refresh Settlement Price" UI feature.',
  })
  @ApiResponse({
    status: 200,
    description: 'Pricing breakdown calculated successfully',
  })
  async calculateMockPricing(@Body() dto: CalculatePricingDto) {
    return this.productService.calculateMockPricing(dto);
  }

  @Patch('variants/pricing')
  @Roles('vendor', 'admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update variant pricing & inventory (Step 4)',
    description:
      'Update pricing, delivery charges, dimensions, and inventory quantity for one or more variants. This is where you set the stock/quantity for each variant.',
  })
  @ApiResponse({
    status: 200,
    description: 'Variant pricing and inventory updated successfully',
  })
  async updateVariantPricing(
    @Body() dto: UpdateVariantPricingDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user.sub;
    const result = await this.productService.updateVariantPricing(dto, userId);

    return {
      ...result,
      message: 'Variant pricing updated successfully',
    };
  }

  @Get('variants/:variantId/price-breakdown')
  @Roles('vendor', 'admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get variant price breakdown',
    description:
      'Get detailed price breakdown for a specific variant including MRP, delivery costs, and calculated prices',
  })
  @ApiResponse({
    status: 200,
    description: 'Price breakdown retrieved successfully',
  })
  async getVariantPriceBreakdown(
    @Param('variantId') variantId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user.sub;
    const variant = await this.productService.getVariantPriceBreakdown(
      variantId,
      userId,
    );

    return {
      variantId: variant.id,
      aavakSku: variant.aavakSku,
      breakdown: {
        mrp: (variant.mrp || 0).toFixed(2),
        sellingPrice: (variant.sellingPrice || 0).toFixed(2),
        aavakCoinsPrice: variant.aavakCoinsPrice || 0,
        localCost: variant.deliveryCharges?.local?.cost || 0,
        regionalCost: variant.deliveryCharges?.regional?.cost || 0,
        nationalCost: variant.deliveryCharges?.national?.cost || 0,
        dimensions: variant.dimensions,
        calculatedPrices: {
          onLocal:
            (variant.mrp || 0) - (variant.deliveryCharges?.local?.cost || 0),
          onRegional:
            (variant.mrp || 0) - (variant.deliveryCharges?.regional?.cost || 0),
          onNational:
            (variant.mrp || 0) - (variant.deliveryCharges?.national?.cost || 0),
          userGets: variant.aavakCoinsPrice || 0,
        },
      },
    };
  }
}
