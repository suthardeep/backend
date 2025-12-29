import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';
import { Product } from '../entities/product.entity';
import { ProductVariant } from '../entities/product-variant.entity';
import { PricingHistory } from '../entities/pricing-history.entity';
import { CreateProductDto } from '../dto/create-product.dto';
import { UpdateBasicDetailsDto } from '../dto/update-basic-details.dto';
import { CreateVariantsDto } from '../dto/create-variants.dto';
import { UpdateVariantDetailsDto } from '../dto/update-variant-details.dto';
import { UpdateVariantPricingDto } from '../dto/update-variant-pricing.dto';
import { CalculatePricingDto } from '../dto/calculate-pricing.dto';
import { BulkUpdateVariantDetailsDto } from '../dto/bulk-update-variant-details.dto';
import { ProductStatus } from '../../../../common/src/enums/product-status.enum';

@Injectable()
export class ProductService {
  constructor(
    @InjectRepository(Product)
    private productRepository: Repository<Product>,
    @InjectRepository(ProductVariant)
    private variantRepository: Repository<ProductVariant>,
    @InjectRepository(PricingHistory)
    private pricingHistoryRepository: Repository<PricingHistory>,
    @Inject('VENDOR_SERVICE')
    private vendorClient: ClientProxy,
  ) {}

  /**
   * Create product (vendor or admin)
   */
  async createProduct(
    dto: CreateProductDto,
    creatorId: string,
    creatorType: 'vendor' | 'admin',
  ): Promise<Product> {
    // Validate categories array
    if (!dto.categories || dto.categories.length === 0) {
      throw new BadRequestException(
        'Categories array is required and cannot be empty',
      );
    }

    // Validate brand name if hasBrand is true
    if (dto.hasBrand && !dto.brandName) {
      throw new BadRequestException(
        'Brand name is required when hasBrand is true',
      );
    }

    // Check if external SKU already exists for this vendor
    const vendorId = creatorType === 'vendor' ? creatorId : undefined;

    if (vendorId) {
      const existingProduct = await this.productRepository.findOne({
        where: {
          vendorId,
          externalSku: dto.externalSku,
        },
      });

      if (existingProduct) {
        throw new ConflictException(
          `Product with SKU "${dto.externalSku}" already exists for this vendor`,
        );
      }
    }

    // Denormalize category data from categories array
    const categoryPath = dto.categories.map((cat) => cat.name); // ["Electronics", "Smartphones"] - for UI breadcrumbs
    const categoryId = dto.categories[dto.categories.length - 1].id; // Last category ID - for queries/joins
    const categoriesData = dto.categories.map((cat) => ({ ...cat })); // Deep clone to avoid reference issues

    // Debug logging
    console.log('Input categories:', JSON.stringify(dto.categories));
    console.log('Cloned categories:', JSON.stringify(categoriesData));
    console.log('Category path:', JSON.stringify(categoryPath));

    // Create product
    const productData: Partial<Product> = {
      name: dto.name,
      categoryId, // Denormalized: last category ID (for efficient queries)
      categoryPath, // Denormalized: array of category NAMES (for UI breadcrumb display)
      categories: categoriesData, // Full objects (REST principle: return same format as input)
      externalSku: dto.externalSku,
      hasVariants: dto.hasVariants,
      brandName: dto.brandName,
      brandId: dto.brandId,
      brandLogoUrl: dto.brandLogo,
      createdBy: creatorType,
      status: ProductStatus.DRAFT,
    };

    if (creatorType === 'vendor') {
      productData.vendorId = creatorId;
    } else {
      productData.createdByAdminId = creatorId;
    }

    // Create and save product
    const product = this.productRepository.create(productData);
    return this.productRepository.save(product);
  }

  /**
   * Update basic details (Step 2)
   * If hasVariants = false, automatically create a single variant
   */
  async updateBasicDetails(
    productId: string,
    dto: UpdateBasicDetailsDto,
  ): Promise<Product & { variants?: ProductVariant[] }> {
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Update basic details
    product.description = dto.description;
    product.bulletPoints = dto.bulletPoints;
    product.mediaUrls = dto.mediaUrls;
    product.modelNumber = dto.modelNumber;
    product.modelName = dto.modelName;
    product.isFragile = dto.isFragile ?? false;
    product.manufacturerName = dto.manufacturerName;
    product.packerDetails = dto.packerDetails;
    product.importerDetails = dto.importerDetails;
    product.tags = dto.tags;
    product.hsnCode = dto.hsnCode;
    product.gstRate = dto.gstRate;
    product.cessCode = dto.cessCode;
    product.customFields = dto.customFields;

    // Note: targetAge, targetGender, and quantity are stored at variant level only

    await this.productRepository.save(product);

    // If product has NO variants, auto-create a single variant
    if (!product.hasVariants) {
      // Check if variant already exists
      const existingVariant = await this.variantRepository.findOne({
        where: { productId: product.id },
      });

      // Get variant data from variants array (if provided)
      const variantData = dto.variants?.[0];

      if (!existingVariant) {
        // Check sellerSku uniqueness if provided
        if (variantData?.sellerSku) {
          const vendorId = product.vendorId || product.createdByAdminId;
          const duplicateSku = await this.variantRepository.findOne({
            where: { vendorId, sellerSku: variantData.sellerSku },
          });

          if (duplicateSku) {
            throw new BadRequestException(
              `Seller SKU "${variantData.sellerSku}" already exists`,
            );
          }
        }

        // Generate Aavak SKU
        const aavakSku = this.generateAavakSku(productId, {});

        // Create single variant
        const vendorId = product.vendorId || product.createdByAdminId;
        const variant = this.variantRepository.create({
          productId: product.id,
          vendorId,
          aavakSku,
          sellerSku: variantData?.sellerSku,
          attributes: {}, // No attributes for single-variant products
          targetAge: variantData?.targetAge,
          targetGender: variantData?.targetGender,
          quantity: variantData?.quantity ?? 0,
          isActive: true,
        });

        await this.variantRepository.save(variant);
      } else if (variantData) {
        // If variant exists and new data provided, update it
        if (variantData.sellerSku !== undefined) {
          // Check uniqueness if updating sellerSku
          if (variantData.sellerSku) {
            const vendorId = product.vendorId || product.createdByAdminId;
            const duplicateSku = await this.variantRepository.findOne({
              where: { vendorId, sellerSku: variantData.sellerSku },
            });

            if (duplicateSku && duplicateSku.id !== existingVariant.id) {
              throw new BadRequestException(
                `Seller SKU "${variantData.sellerSku}" already exists`,
              );
            }
          }
          existingVariant.sellerSku = variantData.sellerSku;
        }
        if (variantData.targetAge !== undefined) {
          existingVariant.targetAge = variantData.targetAge;
        }
        if (variantData.targetGender !== undefined) {
          existingVariant.targetGender = variantData.targetGender;
        }
        if (variantData.quantity !== undefined) {
          existingVariant.quantity = variantData.quantity;
        }
        await this.variantRepository.save(existingVariant);
      }
    }

    // Return product with variants (for hasVariants=false, include the auto-created variant)
    if (!product.hasVariants) {
      const variants = await this.variantRepository.find({
        where: { productId: product.id },
      });
      return { ...product, variants };
    }

    return product;
  }

  /**
   * Get products for authenticated user (vendor or admin)
   */
  async getMyProducts(filters: {
    userId: string;
    userType: 'vendor' | 'admin';
    search?: string;
    status?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{
    data: Array<{
      id: string;
      name: string;
      externalSku: string;
      categoryName: string | null;
      thumbnailUrl: string | null;
      pricing: { minPrice: number | null; maxPrice: number | null };
      basePrice: number | null;
      settlementPrice: number | null;
      quantity: number;
      status: string;
      createdAt: Date;
      updatedAt: Date;
    }>;
    meta: any;
  }> {
    const page = filters.page || 1;
    const pageSize = Math.min(filters.pageSize || 20, 100);
    const skip = (page - 1) * pageSize;

    const queryBuilder = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.variants', 'variants');

    // Filter by user type
    if (filters.userType === 'vendor') {
      queryBuilder.andWhere('product.vendorId = :userId', {
        userId: filters.userId,
      });
    } else if (filters.userType === 'admin') {
      queryBuilder.andWhere('product.createdByAdminId = :userId', {
        userId: filters.userId,
      });
    }

    // Search filter
    if (filters.search) {
      queryBuilder.andWhere(
        '(product.name LIKE :search OR product.externalSku LIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    // Status filter
    if (filters.status) {
      queryBuilder.andWhere('product.status = :status', {
        status: filters.status,
      });
    }

    // Get total count
    const totalRows = await queryBuilder.getCount();

    // Apply pagination and get results
    const products = await queryBuilder
      .orderBy('product.createdAt', 'DESC')
      .skip(skip)
      .take(pageSize)
      .getMany();

    // Transform to include pricing
    const data = products.map((product) => {
      const variants = product['variants'] || [];
      const prices = variants
        .filter((v) => v.sellingPrice)
        .map((v) => v.sellingPrice as number);

      const totalQuantity = variants.reduce(
        (sum, v) => sum + (v.quantity || 0),
        0,
      );

      const categoryName =
        product.categoryPath && product.categoryPath.length > 0
          ? product.categoryPath[product.categoryPath.length - 1]
          : null;

      return {
        id: product.id,
        name: product.name,
        externalSku: product.externalSku,
        categoryName,
        thumbnailUrl: product.mediaUrls?.[0] || null,
        pricing: {
          minPrice: prices.length > 0 ? Math.min(...prices) : null,
          maxPrice: prices.length > 0 ? Math.max(...prices) : null,
        },
        basePrice: prices.length > 0 ? Math.max(...prices) : null,
        settlementPrice:
          prices.length > 0 ? Math.round(Math.max(...prices) * 0.9) : null, // 90% of base price
        quantity: totalQuantity,
        status: product.status,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt,
      };
    });

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalRows / pageSize);

    return {
      data,
      meta: {
        currentPage: page,
        pageSize,
        totalPages,
        totalRows,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  /**
   * Get product by ID with ownership verification
   */
  async getProductById(
    productId: string,
    userId: string,
  ): Promise<Product & { variants: ProductVariant[] }> {
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Verify ownership (vendor can only view their own products, admin can view their own)
    const isOwner =
      product.vendorId === userId || product.createdByAdminId === userId;

    if (!isOwner) {
      throw new BadRequestException('You do not have access to this product');
    }

    // Fetch variants with targetAge, targetGender, and quantity
    const variants = await this.variantRepository.find({
      where: { productId: product.id },
    });

    return { ...product, variants };
  }

  /**
   * Generate unique Aavak SKU for variant
   */
  private generateAavakSku(
    productId: string,
    attributes: Record<string, unknown>,
  ): string {
    // Extract key attributes for SKU
    const size = (attributes.size as { name?: string } | undefined)?.name || '';
    const color = attributes.color as
      | string
      | { name: string; hex: string }
      | undefined;

    // Create short codes
    const sizeCode = size.substring(0, 2).toUpperCase();
    const colorCode = this.getColorCode(color);

    // Generate: AAVK-{PRODUCT_PREFIX}-{SIZE}-{COLOR}-{RANDOM}
    const productPrefix = productId.substring(0, 8).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();

    return `AAVK-${productPrefix}-${sizeCode}-${colorCode}-${random}`;
  }

  /**
   * Convert color hex to short code
   */
  private getColorCode(
    color: string | { name: string; hex: string } | undefined,
  ): string {
    if (!color) return 'DEF';

    // If color is an object, use the hex value
    const hexValue = typeof color === 'string' ? color : color.hex;

    const colorMap: Record<string, string> = {
      '#FFFFFF': 'WHT',
      '#000000': 'BLK',
      '#EF4444': 'RED',
      '#3B82F6': 'BLU',
      '#10B981': 'GRN',
      '#F59E0B': 'YEL',
      '#8B5CF6': 'PUR',
      '#EC4899': 'PNK',
      '#6B7280': 'GRY',
    };

    if (colorMap[hexValue]) {
      return colorMap[hexValue];
    }

    // If not in map, use first 3 chars of hex (without #)
    return hexValue.replace('#', '').substring(0, 3).toUpperCase();
  }

  /**
   * Create product variants (Step 3)
   */
  async createVariants(
    productId: string,
    dto: CreateVariantsDto,
    userId: string,
  ): Promise<ProductVariant[]> {
    // Validate product exists and belongs to user (vendor or admin)
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Verify ownership
    const isOwner =
      (product.createdBy === 'vendor' && product.vendorId === userId) ||
      (product.createdBy === 'admin' && product.createdByAdminId === userId);

    if (!isOwner) {
      throw new NotFoundException('Product not found');
    }

    if (!product.hasVariants) {
      throw new BadRequestException(
        'Product does not support variants. Set hasVariants=true when creating the product.',
      );
    }

    // Create variants
    const variants: ProductVariant[] = [];

    for (const variantDto of dto.variants) {
      // Generate unique Aavak SKU
      let aavakSku: string = '';
      let isUnique = false;
      let attempts = 0;

      while (!isUnique && attempts < 10) {
        aavakSku = this.generateAavakSku(productId, variantDto);
        const existing = await this.variantRepository.findOne({
          where: { aavakSku },
        });
        if (!existing) {
          isUnique = true;
        } else {
          attempts++;
        }
      }

      if (!isUnique) {
        throw new ConflictException(
          'Failed to generate unique SKU after multiple attempts',
        );
      }

      const variant = this.variantRepository.create({
        productId,
        vendorId: product.vendorId || product.createdByAdminId,
        aavakSku,
        attributes: { ...variantDto }, // Create a deep copy to ensure proper serialization
        isActive: true,
      });

      variants.push(variant);
    }

    // Save variants with proper JSON handling
    const savedVariants: ProductVariant[] = [];
    for (const variant of variants) {
      const saved = await this.variantRepository.save(variant);
      savedVariants.push(saved);
    }

    // Note: minPrice/maxPrice will be 0 until pricing is set in Step 4
    // But we call this for consistency
    await this.recalculateProductDenormalizedFields(productId);

    return savedVariants;
  }

  /**
   * Update variant details (Step 3B)
   */
  async updateVariantDetails(
    variantId: string,
    dto: UpdateVariantDetailsDto,
    userId: string,
  ): Promise<ProductVariant> {
    // Validate variant exists
    const variant = await this.variantRepository.findOne({
      where: { id: variantId },
      relations: ['product'],
    });

    if (!variant) {
      throw new NotFoundException('Variant not found');
    }

    // Verify ownership through product
    const product = await this.productRepository.findOne({
      where: { id: variant.productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const isOwner =
      (product.createdBy === 'vendor' && product.vendorId === userId) ||
      (product.createdBy === 'admin' && product.createdByAdminId === userId);

    if (!isOwner) {
      throw new NotFoundException('Variant not found');
    }

    // Check seller SKU uniqueness
    if (dto.sellerSku) {
      const vendorIdToCheck = product.vendorId || product.createdByAdminId;
      const existingSku = await this.variantRepository.findOne({
        where: { vendorId: vendorIdToCheck, sellerSku: dto.sellerSku },
      });

      if (existingSku && existingSku.id !== variantId) {
        throw new ConflictException(
          `Seller SKU "${dto.sellerSku}" already exists for this vendor`,
        );
      }
    }

    // Update variant details
    variant.sellerSku = dto.sellerSku;
    variant.targetAge = dto.targetAge;
    variant.targetGender = dto.targetGender;
    variant.quantity =
      dto.quantity !== undefined ? dto.quantity : variant.quantity;
    variant.eanUpc = dto.eanUpc;
    variant.description = dto.description;
    variant.mediaUrls = dto.mediaUrls;

    return this.variantRepository.save(variant);
  }

  /**
   * Bulk update variant details (Step 3B - Bulk)
   */
  async bulkUpdateVariantDetails(
    dto: BulkUpdateVariantDetailsDto,
    userId: string,
  ): Promise<{ variantsUpdated: number; variants: ProductVariant[] }> {
    const updatedVariants: ProductVariant[] = [];

    for (const variantUpdate of dto.variants) {
      const variant = await this.updateVariantDetails(
        variantUpdate.variantId,
        variantUpdate,
        userId,
      );
      updatedVariants.push(variant);
    }

    return {
      variantsUpdated: updatedVariants.length,
      variants: updatedVariants,
    };
  }

  /**
   * Calculate detailed price breakdown for UI display
   */
  private getPriceBreakdown(data: {
    mrp: number;
    sellingPrice: number;
    aavakCoinsPrice?: number;
    localCost: number;
    regionalCost: number;
    nationalCost: number;
    dimensions?: any;
  }) {
    const mrp = data.mrp || 0;
    const sellingPrice = data.sellingPrice || 0;
    const coins = data.aavakCoinsPrice || 0;

    // Based on user feedback: onLocal = mrp - cost
    const calculatedPrices = {
      onLocal: mrp - data.localCost,
      onRegional: mrp - data.regionalCost,
      onNational: mrp - data.nationalCost,
      userGets: coins,
    };

    // Return flattened structure matching input + calculations
    return {
      mrp: mrp.toFixed(2),
      sellingPrice: sellingPrice.toFixed(2),
      aavakCoinsPrice: coins,
      localCost: data.localCost,
      regionalCost: data.regionalCost,
      nationalCost: data.nationalCost,
      dimensions: data.dimensions,
      calculatedPrices,
      // Breakdown Table Data (Matching UI columns)
      detailedTable: {
        sellingPrice: {
          local: sellingPrice,
          regional: sellingPrice,
          national: sellingPrice,
        },
        customerShipping: {
          local: 0,
          regional: 0,
          national: 0,
        },
        feesAndTaxes: {
          local: Math.round(sellingPrice * 0.1),
          regional: Math.round(sellingPrice * 0.1),
          national: Math.round(sellingPrice * 0.1),
        },
        tdsTcs: {
          local: Math.round(sellingPrice * 0.01),
          regional: Math.round(sellingPrice * 0.01),
          national: Math.round(sellingPrice * 0.01),
        },
        shippingCharges: {
          local: data.localCost,
          regional: data.regionalCost,
          national: data.nationalCost,
        },
        praisedAavakCoins: {
          local: coins,
          regional: coins,
          national: coins,
        },
        settlementPrice: {
          local: mrp - data.localCost,
          regional: mrp - data.regionalCost,
          national: mrp - data.nationalCost,
        },
      },
    };
  }

  /**
   * Independent Mock API for pricing calculation (Refresh Settlement Price)
   */
  async calculateMockPricing(dto: CalculatePricingDto) {
    return this.getPriceBreakdown({
      mrp: dto.mrp,
      sellingPrice: dto.sellingPrice,
      aavakCoinsPrice: dto.aavakCoinsPrice,
      localCost: dto.localCost,
      regionalCost: dto.regionalCost,
      nationalCost: dto.nationalCost,
      dimensions: dto.dimensions,
    });
  }

  /**
   * Update variant pricing (Step 4 - Bulk)
   */
  async updateVariantPricing(
    dto: UpdateVariantPricingDto,
    userId: string,
  ): Promise<{
    variantsUpdated: number;
    variants: any[];
  }> {
    // Validate all variant IDs and check ownership
    const variantIds = dto.variants.map((v) => v.variantId);
    const variants = await this.variantRepository.find({
      where: variantIds.map((id) => ({ id })),
    });

    if (variants.length !== variantIds.length) {
      throw new BadRequestException('One or more variant IDs are invalid');
    }

    // Verify ownership through first variant's product
    const firstVariant = variants[0];
    const product = await this.productRepository.findOne({
      where: { id: firstVariant.productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const isOwner =
      (product.createdBy === 'vendor' && product.vendorId === userId) ||
      (product.createdBy === 'admin' && product.createdByAdminId === userId);

    if (!isOwner) {
      throw new NotFoundException('Product not found');
    }

    // Determine user role
    const userRole: 'vendor' | 'admin' =
      product.createdBy === 'vendor' && product.vendorId === userId
        ? 'vendor'
        : 'admin';

    // Ensure all variants belong to the same product
    const allSameProduct = variants.every(
      (v) => v.productId === firstVariant.productId,
    );
    if (!allSameProduct) {
      throw new BadRequestException(
        'All variants must belong to the same product',
      );
    }

    // Update each variant
    const updatedVariants: any[] = [];

    for (const variantPricing of dto.variants) {
      const variant = variants.find((v) => v.id === variantPricing.variantId);

      if (!variant) continue;

      // Validate pricing rules
      if (variantPricing.mrp < variantPricing.sellingPrice) {
        throw new BadRequestException(
          `MRP must be greater than or equal to selling price for variant ${variant.aavakSku}`,
        );
      }

      // Capture old pricing values
      const oldPricing = {
        mrp: variant.mrp,
        sellingPrice: variant.sellingPrice,
        aavakCoinsPrice: variant.aavakCoinsPrice,
      };

      // Update pricing
      variant.mrp = variantPricing.mrp;
      variant.sellingPrice = variantPricing.sellingPrice;
      variant.aavakCoinsPrice = variantPricing.aavakCoinsPrice;

      // Update delivery charges
      variant.deliveryCharges = {
        local: { unitDelivered: 1, cost: variantPricing.localCost },
        regional: { unitDelivered: 1, cost: variantPricing.regionalCost },
        national: { unitDelivered: 1, cost: variantPricing.nationalCost },
      };

      // Update dimensions
      variant.dimensions = variantPricing.dimensions;

      await this.variantRepository.save(variant);

      // Log pricing change if any price field changed
      const newPricing = {
        mrp: variant.mrp,
        sellingPrice: variant.sellingPrice,
        aavakCoinsPrice: variant.aavakCoinsPrice,
      };

      const hasChanges =
        oldPricing.mrp !== newPricing.mrp ||
        oldPricing.sellingPrice !== newPricing.sellingPrice ||
        oldPricing.aavakCoinsPrice !== newPricing.aavakCoinsPrice;

      if (hasChanges) {
        await this.logPricingChange(
          variant,
          oldPricing,
          newPricing,
          userId,
          userRole,
        );
      }

      // Get sophisticated breakdown
      const breakdown = this.getPriceBreakdown({
        mrp: variant.mrp,
        sellingPrice: variant.sellingPrice,
        aavakCoinsPrice: variant.aavakCoinsPrice,
        localCost: variantPricing.localCost,
        regionalCost: variantPricing.regionalCost,
        nationalCost: variantPricing.nationalCost,
        dimensions: variant.dimensions,
      });

      updatedVariants.push({
        variantId: variant.id,
        aavakSku: variant.aavakSku,
        breakdown,
      });
    }

    // Recalculate product's minPrice and maxPrice
    await this.recalculateProductDenormalizedFields(firstVariant.productId);

    return {
      variantsUpdated: updatedVariants.length,
      variants: updatedVariants,
    };
  }

  /**
   * Recalculate denormalized fields on Product from variants
   * Called after variant creation/update/pricing changes
   */
  private async recalculateProductDenormalizedFields(
    productId: string,
  ): Promise<void> {
    // Get all active variants for the product
    const variants = await this.variantRepository.find({
      where: { productId, isActive: true },
    });

    const product = await this.productRepository.findOne({
      where: { id: productId },
    });

    if (!product) {
      return;
    }

    // Calculate minPrice and maxPrice from variant selling prices
    if (variants.length > 0) {
      const prices = variants
        .map((v) => v.sellingPrice)
        .filter((price) => price !== null && price !== undefined);

      if (prices.length > 0) {
        product.minPrice = Math.min(...prices);
        product.maxPrice = Math.max(...prices);
      } else {
        product.minPrice = 0;
        product.maxPrice = 0;
      }
    } else {
      product.minPrice = 0;
      product.maxPrice = 0;
    }

    // Note: avgRating and reviewCount are updated when reviews are created/updated
    // Note: viewCount is incremented in public API
    // Note: soldCount is updated when orders are completed

    await this.productRepository.save(product);
  }

  /**
   * Get product with variants
   */
  async getProductWithVariants(
    productId: string,
    userId?: string,
  ): Promise<Product & { variants: ProductVariant[] }> {
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Verify ownership if userId provided
    if (userId) {
      const isOwner =
        (product.createdBy === 'vendor' && product.vendorId === userId) ||
        (product.createdBy === 'admin' && product.createdByAdminId === userId);

      if (!isOwner) {
        throw new NotFoundException('Product not found');
      }
    }

    const variants = await this.variantRepository.find({
      where: { productId, isActive: true },
    });

    return { ...product, variants };
  }

  /**
   * Submit product for verification
   * Validates that all required steps are complete
   */
  async submitForVerification(
    productId: string,
    userId: string,
  ): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Verify ownership
    const isOwner =
      (product.createdBy === 'vendor' && product.vendorId === userId) ||
      (product.createdBy === 'admin' && product.createdByAdminId === userId);

    if (!isOwner) {
      throw new NotFoundException('Product not found');
    }

    // Validation: Check if product is already under_review or approved
    if (
      [
        ProductStatus.UNDER_REVIEW,
        ProductStatus.APPROVED,
        ProductStatus.ACTIVE,
      ].includes(product.status)
    ) {
      throw new BadRequestException(
        `Product is already ${product.status}. Cannot submit again.`,
      );
    }

    // Validation: Step 1 - Basic product info (already exists)
    if (!product.name || !product.categoryId || !product.externalSku) {
      throw new BadRequestException(
        'Product basic information incomplete (Step 1)',
      );
    }

    // Validation: Step 2 - Basic details
    if (!product.description || !product.hsnCode || !product.gstRate) {
      throw new BadRequestException(
        'Product basic details incomplete (Step 2). Description, HSN code, and GST rate are required.',
      );
    }

    // Validation: Step 3 - Variants must exist
    const variants = await this.variantRepository.find({
      where: { productId: product.id, isActive: true },
    });

    if (variants.length === 0) {
      throw new BadRequestException(
        'No variants found. Please create at least one variant (Step 2 for single-variant or Step 3 for multi-variant products).',
      );
    }

    // Validation: All variants must have seller SKU
    const variantsWithoutSku = variants.filter((v) => !v.sellerSku);
    if (variantsWithoutSku.length > 0) {
      throw new BadRequestException(
        `${variantsWithoutSku.length} variant(s) missing seller SKU. Please complete variant details (Step 3B).`,
      );
    }

    // Validation: All variants must have pricing
    const variantsWithoutPricing = variants.filter(
      (v) => !v.mrp || !v.sellingPrice,
    );
    if (variantsWithoutPricing.length > 0) {
      throw new BadRequestException(
        `${variantsWithoutPricing.length} variant(s) missing pricing information. Please complete pricing (Step 4).`,
      );
    }

    // All validations passed - update product status
    product.status = ProductStatus.UNDER_REVIEW;

    return this.productRepository.save(product);
  }

  /**
   * List products for admin with pagination and filters
   */
  async listProductsForAdmin(filters: {
    search?: string;
    status?: string;
    categoryId?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{
    data: Array<{
      id: string;
      name: string;
      externalSku: string;
      thumbnailUrl: string | null;
      categoryName: string | null;
      pricing: { minPrice: number | null; maxPrice: number | null };
      basePrice: number | null;
      settlementPrice: number | null;
      quantity: number;
      status: string;
      rating: number;
      ratingCount: number;
      vendorId: string | undefined;
      vendorName: string | null;
      updatedAt: Date;
    }>;
    meta: {
      currentPage: number;
      pageSize: number;
      totalPages: number;
      currentRows: number;
      totalRows: number;
      hasNextPage: boolean;
      hasPrevPage: boolean;
    };
  }> {
    const page = filters.page || 1;
    const pageSize = Math.min(filters.pageSize || 20, 100);
    const skip = (page - 1) * pageSize;

    const queryBuilder = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.variants', 'variants');

    // Search filter
    if (filters.search) {
      queryBuilder.andWhere(
        '(product.name LIKE :search OR product.externalSku LIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    // Status filter
    if (filters.status) {
      queryBuilder.andWhere('product.status = :status', {
        status: filters.status,
      });
    }

    // Category filter
    if (filters.categoryId) {
      queryBuilder.andWhere('product.categoryId = :categoryId', {
        categoryId: filters.categoryId,
      });
    }

    // Date range filter
    if (filters.dateFrom) {
      queryBuilder.andWhere('product.createdAt >= :dateFrom', {
        dateFrom: new Date(filters.dateFrom),
      });
    }
    if (filters.dateTo) {
      queryBuilder.andWhere('product.createdAt <= :dateTo', {
        dateTo: new Date(filters.dateTo),
      });
    }

    // Get total count
    const totalRows = await queryBuilder.getCount();

    // Apply pagination and get results
    const products = await queryBuilder
      .orderBy('product.updatedAt', 'DESC')
      .skip(skip)
      .take(pageSize)
      .getMany();

    // Fetch vendor names via RabbitMQ RPC
    const vendorIds = [
      ...new Set(products.map((p) => p.vendorId).filter(Boolean)),
    ];
    let vendorMap = new Map<string, string>();

    if (vendorIds.length > 0) {
      try {
        const vendors = await firstValueFrom(
          this.vendorClient
            .send<
              Array<{ id: string; businessName: string }>
            >('get-vendors-by-ids', { ids: vendorIds })
            .pipe(timeout(5000)),
        );
        vendorMap = new Map(vendors.map((v) => [v.id, v.businessName]));
      } catch (error) {
        console.error(
          '❌ Failed to fetch vendor names via RPC:',
          error.message,
        );
        // Continue without vendor names if RPC fails
      }
    }

    // Transform to list item format
    const data = products.map((product) => {
      const variants = product['variants'] || [];
      const prices = variants
        .filter((v) => v.sellingPrice)
        .map((v) => v.sellingPrice as number);

      // Calculate total quantity from all variants
      const totalQuantity = variants.reduce(
        (sum, v) => sum + (v.quantity || 0),
        0,
      );

      // Get category name from categoryPath (last element is the most specific category)
      const categoryName =
        product.categoryPath && product.categoryPath.length > 0
          ? product.categoryPath[product.categoryPath.length - 1]
          : null;

      return {
        id: product.id,
        name: product.name,
        externalSku: product.externalSku,
        thumbnailUrl: product.mediaUrls?.[0] || null,
        categoryName,
        pricing: {
          minPrice: prices.length > 0 ? Math.min(...prices) : null,
          maxPrice: prices.length > 0 ? Math.max(...prices) : null,
        },
        basePrice: prices.length > 0 ? Math.max(...prices) : null,
        settlementPrice:
          prices.length > 0 ? Math.round(Math.max(...prices) * 0.9) : null, // 90% of base price
        quantity: totalQuantity,
        status: product.status,
        rating: Math.round((Math.random() * 4 + 1) * 10) / 10, // Random 1.0 to 5.0
        ratingCount: Math.floor(Math.random() * 71 + 20), // Random 20 to 90
        vendorId: product.vendorId,
        vendorName: product.vendorId
          ? vendorMap.get(product.vendorId) || 'Unknown'
          : null,
        updatedAt: product.updatedAt,
      };
    });

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalRows / pageSize);

    return {
      data,
      meta: {
        currentPage: page,
        pageSize,
        totalPages,
        currentRows: data.length,
        totalRows,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  /**
   * Get product details for admin
   */
  async getProductDetailsForAdmin(productId: string): Promise<{
    product: Product;
    vendor: { id: string | undefined };
    variants: Array<{
      id: string;
      aavakSku: string;
      sellerSku: string | undefined;
      attributes: any;
      mrp: number | undefined;
      sellingPrice: number | undefined;
      quantity: number;
      targetAge: string | undefined;
      targetGender: string | undefined;
    }>;
  }> {
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const variants = await this.variantRepository.find({
      where: { productId: product.id },
    });

    return {
      product: {
        ...product,
      },
      vendor: {
        id: product.vendorId,
        // TODO: Fetch vendor details if needed
      },
      variants: variants.map((v) => ({
        id: v.id,
        aavakSku: v.aavakSku,
        sellerSku: v.sellerSku,
        attributes: v.attributes,
        mrp: v.mrp,
        sellingPrice: v.sellingPrice,
        quantity: v.quantity,
        targetAge: v.targetAge,
        targetGender: v.targetGender,
      })),
    };
  }

  /**
   * Approve product (Admin only)
   */
  async approveProduct(
    productId: string,
    adminId: string,
    adminNotes?: string,
  ): Promise<{
    message: string;
    productId: string;
    status: string;
    approvedBy: string;
    approvedAt: Date;
  }> {
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (product.status !== ProductStatus.UNDER_REVIEW) {
      throw new BadRequestException(
        `Cannot approve product with status "${product.status}". Only under_review products can be approved.`,
      );
    }

    // Update product
    product.status = ProductStatus.APPROVED;
    product.approvedAt = new Date();
    product.approvedBy = adminId;
    product.adminNotes = adminNotes;

    // Clear rejection data
    product.rejectedAt = undefined;
    product.rejectedBy = undefined;
    product.rejectionReason = undefined;
    product.rejectedFields = undefined;

    await this.productRepository.save(product);

    return {
      message: 'Product approved successfully',
      productId: product.id,
      status: product.status,
      approvedBy: adminId,
      approvedAt: product.approvedAt,
    };
  }

  /**
   * Reject product (Admin only)
   */
  async rejectProduct(
    productId: string,
    adminId: string,
    rejectionReason: string,
    rejectedFields?: string[],
  ): Promise<{
    message: string;
    productId: string;
    status: string;
    rejectionReason: string;
    rejectedFields?: string[];
    rejectedBy: string;
    rejectedAt: Date;
  }> {
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (product.status !== ProductStatus.UNDER_REVIEW) {
      throw new BadRequestException(
        `Cannot reject product with status "${product.status}". Only under_review products can be rejected.`,
      );
    }

    // Update product
    product.status = ProductStatus.DRAFT; // Back to draft for vendor to fix
    product.rejectedAt = new Date();
    product.rejectedBy = adminId;
    product.rejectionReason = rejectionReason;
    product.rejectedFields = rejectedFields;

    await this.productRepository.save(product);

    return {
      message: 'Product rejected successfully',
      productId: product.id,
      status: product.status,
      rejectionReason,
      rejectedFields,
      rejectedBy: adminId,
      rejectedAt: product.rejectedAt,
    };
  }

  /**
   * Activate product (Admin only)
   */
  async activateProduct(productId: string): Promise<{
    message: string;
    productId: string;
    status: string;
  }> {
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (product.status !== ProductStatus.APPROVED) {
      throw new BadRequestException(
        `Cannot activate product with status "${product.status}". Only approved products can be activated.`,
      );
    }

    product.status = ProductStatus.ACTIVE;
    await this.productRepository.save(product);

    return {
      message: 'Product activated successfully',
      productId: product.id,
      status: product.status,
    };
  }

  /**
   * Deactivate product (Admin only)
   */
  async deactivateProduct(productId: string): Promise<{
    message: string;
    productId: string;
    status: string;
  }> {
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (product.status !== ProductStatus.ACTIVE) {
      throw new BadRequestException(
        `Cannot deactivate product with status "${product.status}". Only active products can be deactivated.`,
      );
    }

    product.status = ProductStatus.INACTIVE;
    await this.productRepository.save(product);

    return {
      message: 'Product deactivated successfully',
      productId: product.id,
      status: product.status,
    };
  }

  /**
   * Get variant price breakdown
   */
  async getVariantPriceBreakdown(
    variantId: string,
    userId: string,
  ): Promise<ProductVariant> {
    const variant = await this.variantRepository.findOne({
      where: { id: variantId },
    });

    if (!variant) {
      throw new NotFoundException('Variant not found');
    }

    // Verify ownership through product
    const product = await this.productRepository.findOne({
      where: { id: variant.productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const isOwner =
      (product.createdBy === 'vendor' && product.vendorId === userId) ||
      (product.createdBy === 'admin' && product.createdByAdminId === userId);

    if (!isOwner) {
      throw new NotFoundException('Variant not found');
    }

    return variant;
  }

  /**
   * Log pricing change to history
   */
  private async logPricingChange(
    variant: ProductVariant,
    oldData: { mrp?: number; sellingPrice?: number; aavakCoinsPrice?: number },
    newData: { mrp?: number; sellingPrice?: number; aavakCoinsPrice?: number },
    userId: string,
    role: 'vendor' | 'admin',
  ): Promise<void> {
    await this.pricingHistoryRepository.insert({
      variantId: variant.id,
      productId: variant.productId,
      oldMrp: oldData.mrp,
      oldSellingPrice: oldData.sellingPrice,
      oldAavakCoinsPrice: oldData.aavakCoinsPrice,
      newMrp: newData.mrp,
      newSellingPrice: newData.sellingPrice,
      newAavakCoinsPrice: newData.aavakCoinsPrice,
      changedBy: userId,
      changedByRole: role,
    });
  }

  /**
   * Get pricing history for a variant
   */
  async getVariantPricingHistory(variantId: string): Promise<PricingHistory[]> {
    return this.pricingHistoryRepository.find({
      where: { variantId },
      order: { changedAt: 'DESC' },
    });
  }
}
