import {
  Controller,
  Post,
  Patch,
  Param,
  Body,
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
  ApiBody,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { VendorGuard } from '../../../../common/src/guards/vendor.guard';
import { TransformInterceptor } from '../../../../common/src/interceptors/transform.interceptor';
import { ProductService } from '../services/product.service';
import { CreateProductDto } from '../dto/create-product.dto';
import { UpdateBasicDetailsDto } from '../dto/update-basic-details.dto';
import { CreateVariantsDto } from '../dto/create-variants.dto';
import { UpdateVariantDetailsDto } from '../dto/update-variant-details.dto';
import { UpdateVariantPricingDto } from '../dto/update-variant-pricing.dto';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';

/**
 * Vendor-facing product endpoints
 */
@ApiTags('Vendor - Products')
@ApiBearerAuth('bearerAuth')
@Controller('vendor/products')
@UseGuards(JwtAuthGuard, VendorGuard)
@UseInterceptors(TransformInterceptor)
export class ProductVendorController {
  constructor(private readonly productService: ProductService) {}

  @Post('draft')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create product draft (Step 1)',
    description: 'Create a new product in draft status',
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
    const vendorId = req.user.sub;
    const product = await this.productService.createProduct(
      dto,
      vendorId,
      'vendor',
    );

    return {
      ...product,
      message: 'Product draft created successfully',
    };
  }

  @Patch(':id/basic-details')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update basic details (Step 2)',
    description:
      'Update product description, media, manufacturer details, and tax info. For single-variant products (hasVariants=false), you can also provide sellerSku, targetAge, and targetGender here instead of in Step 3.',
  })
  @ApiResponse({
    status: 200,
    description: 'Basic details updated successfully',
    schema: {
      example: {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Premium Cotton T-Shirt',
        description: 'Comfortable cotton t-shirt...',
        hasVariants: false,
        message: 'Basic details updated successfully',
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Product not found',
  })
  async updateBasicDetails(
    @Param('id') id: string,
    @Body() dto: UpdateBasicDetailsDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const vendorId = req.user.sub;
    const product = await this.productService.updateBasicDetails(id, dto);

    return {
      ...product,
      message: 'Basic details updated successfully',
    };
  }

  @Post(':id/variants')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create product variants (Step 3)',
    description:
      'Create variant combinations with dynamic attributes. Attributes are completely flexible and category-specific. Each variant represents a unique combination of attributes (e.g., size+color, storage+ram, weight+packaging).',
  })
  @ApiBody({
    type: CreateVariantsDto,
    examples: {
      fashion: {
        summary: 'Fashion (T-Shirt)',
        description: 'Example for clothing with size, color, material variants',
        value: {
          variants: [
            {
              size: 'M',
              color: 'Black',
              material: 'Cotton',
              pattern: 'Striped',
              fit: 'Regular Fit',
            },
            {
              size: 'L',
              color: 'White',
              material: 'Cotton',
              pattern: 'Solid',
              fit: 'Slim Fit',
            },
          ],
        },
      },
      electronics: {
        summary: 'Electronics (Phone)',
        description: 'Example for phone with storage, color, RAM variants',
        value: {
          variants: [
            {
              storage: '256 GB',
              color: 'Natural Titanium',
              ram: '8 GB',
              connectivity: '5G',
              processor: 'A17 Pro',
            },
            {
              storage: '512 GB',
              color: 'Blue Titanium',
              ram: '8 GB',
              connectivity: '5G',
              processor: 'A17 Pro',
            },
          ],
        },
      },
      grocery: {
        summary: 'Grocery (Spices)',
        description:
          'Example for packaged goods with weight, packaging variants',
        value: {
          variants: [
            {
              weight: '100g',
              packaging: 'Pouch',
              organic: 'Yes',
            },
            {
              weight: '500g',
              packaging: 'Jar',
              organic: 'Yes',
            },
          ],
        },
      },
      furniture: {
        summary: 'Furniture (Chair)',
        description:
          'Example for furniture with color, material, finish variants',
        value: {
          variants: [
            {
              color: 'Walnut Brown',
              material: 'Solid Wood',
              finish: 'Matte',
              armrest: 'Yes',
            },
            {
              color: 'Natural Oak',
              material: 'Engineered Wood',
              finish: 'Glossy',
              armrest: 'No',
            },
          ],
        },
      },
    },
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
          {
            id: '660e8400-e29b-41d4-a716-446655440002',
            aavakSku: 'AAVAK-PROD-001-VAR-002',
            attributes: {
              size: 'L',
              color: 'White',
              material: 'Cotton',
            },
          },
        ],
        message: 'Variants created successfully',
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Product not found',
  })
  async createVariants(
    @Param('id') id: string,
    @Body() dto: CreateVariantsDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const vendorId = req.user.sub;
    const variants = await this.productService.createVariants(
      id,
      dto,
      vendorId,
    );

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

  @Patch(':productId/variants/:variantId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update variant details (Step 3B)',
    description: 'Update SKU, legal info, and media for a specific variant',
  })
  @ApiResponse({
    status: 200,
    description: 'Variant details updated successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Variant not found',
  })
  async updateVariantDetails(
    @Param('productId') productId: string,
    @Param('variantId') variantId: string,
    @Body() dto: UpdateVariantDetailsDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const vendorId = req.user.sub;
    const variant = await this.productService.updateVariantDetails(
      variantId,
      dto,
      vendorId,
    );

    return {
      ...variant,
      message: 'Variant details updated successfully',
    };
  }

  @Patch(':id/variants/pricing')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update variant pricing & inventory (Step 4)',
    description:
      'Update pricing, delivery charges, dimensions, and inventory quantity for all variants. This is where you set the stock/quantity for each variant.',
  })
  @ApiResponse({
    status: 200,
    description: 'Variant pricing and inventory updated successfully',
    schema: {
      example: {
        variantsUpdated: 2,
        message: 'Variant pricing updated successfully',
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Product not found',
  })
  async updateVariantPricing(
    @Param('id') id: string,
    @Body() dto: UpdateVariantPricingDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const vendorId = req.user.sub;
    const result = await this.productService.updateVariantPricing(
      dto,
      vendorId,
    );

    return {
      ...result,
      message: 'Variant pricing updated successfully',
    };
  }
}
