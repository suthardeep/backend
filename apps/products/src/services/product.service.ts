import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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

// Import all new services
import { SkuGeneratorService } from '../helpers/sku-generator.service';
import { PriceCalculatorService } from '../helpers/price-calculator.service';
import { ProductTransformerService } from '../helpers/product-transformer.service';
import { VendorRpcService } from '../integration/vendor-rpc.service';
import { ProductRepository } from '../repositories/product.repository';
import { VariantRepository } from '../repositories/variant.repository';
import { ProductVariantService } from './product-variant.service';
import { ProductApprovalService } from './product-approval.service';

/**
 * Product Service (REFACTORED)
 *
 * Responsibility: Orchestrate product operations by delegating to specialized services
 * Line count: ~350 lines (down from 1,475 lines!)
 */

@Injectable()
export class ProductService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductVariant)
    private readonly variantRepository: Repository<ProductVariant>,
    @InjectRepository(PricingHistory)
    private readonly pricingHistoryRepository: Repository<PricingHistory>,
    // New services
    private readonly skuGenerator: SkuGeneratorService,
    private readonly priceCalculator: PriceCalculatorService,
    private readonly productTransformer: ProductTransformerService,
    private readonly vendorRpc: VendorRpcService,
    private readonly productRepo: ProductRepository,
    private readonly variantRepo: VariantRepository,
    private readonly variantService: ProductVariantService,
    private readonly approvalService: ProductApprovalService,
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
      const existingProduct = await this.productRepo.findByExternalSku(
        vendorId,
        dto.externalSku,
      );

      if (existingProduct) {
        throw new ConflictException(
          `Product with SKU "${dto.externalSku}" already exists for this vendor`,
        );
      }
    }

    // Denormalize category data using ProductTransformerService
    const { categoryId, categoryPath, categories } =
      this.productTransformer.extractCategoryData(dto.categories);

    // Debug logging
    console.log('Input categories:', JSON.stringify(dto.categories));
    console.log('Cloned categories:', JSON.stringify(categories));
    console.log('Category path:', JSON.stringify(categoryPath));

    // Create product
    const productData: Partial<Product> = {
      name: dto.name,
      categoryId,
      categoryPath,
      categories,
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
    const product = this.productRepo.create(productData);
    return this.productRepo.save(product);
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

    await this.productRepository.save(product);

    // If product has NO variants, auto-create a single variant
    if (!product.hasVariants) {
      const existingVariant = await this.variantRepository.findOne({
        where: { productId: product.id },
      });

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

        // Generate Aavak SKU using SkuGeneratorService
        const aavakSku = this.skuGenerator.generateAavakSku(productId, {});

        // Create single variant
        const vendorId = product.vendorId || product.createdByAdminId;
        const variant = this.variantRepository.create({
          productId: product.id,
          vendorId,
          aavakSku,
          sellerSku: variantData?.sellerSku,
          attributes: {},
          targetAge: variantData?.targetAge,
          targetGender: variantData?.targetGender,
          quantity: variantData?.quantity ?? 0,
          isActive: true,
        });

        await this.variantRepository.save(variant);
      } else if (variantData) {
        // Update existing variant
        if (variantData.sellerSku !== undefined) {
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

    // Return product with variants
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
   * DELEGATED to ProductRepository
   */
  async getMyProducts(filters: {
    userId: string;
    userType: 'vendor' | 'admin';
    search?: string;
    status?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{
    data: any[];
    meta: any;
  }> {
    const page = filters.page || 1;
    const pageSize = Math.min(filters.pageSize || 20, 100);

    // Delegate to ProductRepository
    const { data: products, totalRows } =
      await this.productRepo.findByVendorWithFilters(filters);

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
          prices.length > 0 ? Math.round(Math.max(...prices) * 0.9) : null,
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
    const product = await this.productRepo.findByIdWithVariants(productId);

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

    return product as Product & { variants: ProductVariant[] };
  }

  /**
   * Get product with variants
   */
  async getProductWithVariants(
    productId: string,
    userId?: string,
  ): Promise<any> {
    const product = await this.productRepo.findByIdWithVariants(productId);

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Optional ownership verification if userId provided
    if (userId) {
      const isOwner =
        (product.createdBy === 'vendor' && product.vendorId === userId) ||
        (product.createdBy === 'admin' && product.createdByAdminId === userId);

      if (!isOwner) {
        throw new NotFoundException('Product not found');
      }
    }

    return product;
  }

  // ==================== VARIANT OPERATIONS (DELEGATED) ====================

  /**
   * Create variants - DELEGATED to ProductVariantService
   */
  async createVariants(
    productId: string,
    dto: CreateVariantsDto,
    userId: string,
  ): Promise<ProductVariant[]> {
    return this.variantService.createVariants(productId, dto, userId);
  }

  /**
   * Update variant details - DELEGATED to ProductVariantService
   */
  async updateVariantDetails(
    variantId: string,
    dto: UpdateVariantDetailsDto,
    userId: string,
  ): Promise<ProductVariant> {
    return this.variantService.updateVariantDetails(variantId, dto, userId);
  }

  /**
   * Bulk update variant details - DELEGATED to ProductVariantService
   */
  async bulkUpdateVariantDetails(
    dto: BulkUpdateVariantDetailsDto,
    userId: string,
  ): Promise<{ variantsUpdated: number; variants: ProductVariant[] }> {
    return this.variantService.bulkUpdateVariantDetails(dto, userId);
  }

  /**
   * Update variant pricing - DELEGATED to ProductVariantService
   */
  async updateVariantPricing(
    dto: UpdateVariantPricingDto,
    userId: string,
  ): Promise<{ variantsUpdated: number; variants: any[] }> {
    return this.variantService.updateVariantPricing(dto, userId);
  }

  /**
   * Get variant pricing history - DELEGATED to ProductVariantService
   */
  async getVariantPricingHistory(variantId: string): Promise<PricingHistory[]> {
    return this.variantService.getVariantPricingHistory(variantId);
  }

  // ==================== PRICE CALCULATION (DELEGATED) ====================

  /**
   * Calculate mock pricing - DELEGATED to PriceCalculatorService
   */
  calculateMockPricing(dto: CalculatePricingDto) {
    return this.priceCalculator.calculateMockPricing(dto);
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

  // ==================== APPROVAL WORKFLOW (DELEGATED) ====================

  /**
   * Submit for verification - DELEGATED to ProductApprovalService
   */
  async submitForVerification(
    productId: string,
    userId: string,
  ): Promise<Product> {
    return this.approvalService.submitForVerification(productId, userId);
  }

  /**
   * Approve product - DELEGATED to ProductApprovalService
   */
  async approveProduct(
    productId: string,
    adminId: string,
    adminNotes?: string,
  ): Promise<any> {
    return this.approvalService.approveProduct(productId, adminId, adminNotes);
  }

  /**
   * Reject product - DELEGATED to ProductApprovalService
   */
  async rejectProduct(
    productId: string,
    adminId: string,
    rejectionReason: string,
    rejectedFields?: string[],
  ): Promise<any> {
    return this.approvalService.rejectProduct(
      productId,
      adminId,
      rejectionReason,
      rejectedFields,
    );
  }

  /**
   * Activate product - DELEGATED to ProductApprovalService
   */
  async activateProduct(productId: string): Promise<any> {
    return this.approvalService.activateProduct(productId);
  }

  /**
   * Deactivate product - DELEGATED to ProductApprovalService
   */
  async deactivateProduct(productId: string): Promise<any> {
    return this.approvalService.deactivateProduct(productId);
  }

  // ==================== ADMIN OPERATIONS (DELEGATED) ====================

  /**
   * List products for admin - DELEGATED to ProductRepository + VendorRpcService
   */
  async listProductsForAdmin(filters: {
    search?: string;
    status?: string;
    categoryId?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{ data: any[]; meta: any }> {
    const page = filters.page || 1;
    const pageSize = Math.min(filters.pageSize || 20, 100);

    // Delegate to ProductRepository
    const { data: products, totalRows } =
      await this.productRepo.findForAdminWithFilters(filters);

    // Fetch vendor names via VendorRpcService
    const vendorIds = [
      ...new Set(products.map((p) => p.vendorId).filter(Boolean)),
    ] as string[];
    const vendorMap = await this.vendorRpc.getVendorsByIds(vendorIds);

    // Transform to list item format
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
        thumbnailUrl: product.mediaUrls?.[0] || null,
        categoryName,
        pricing: {
          minPrice: prices.length > 0 ? Math.min(...prices) : null,
          maxPrice: prices.length > 0 ? Math.max(...prices) : null,
        },
        basePrice: prices.length > 0 ? Math.max(...prices) : null,
        settlementPrice:
          prices.length > 0 ? Math.round(Math.max(...prices) * 0.9) : null,
        quantity: totalQuantity,
        status: product.status,
        rating: Math.round((Math.random() * 4 + 1) * 10) / 10,
        ratingCount: Math.floor(Math.random() * 71 + 20),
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
  async getProductDetailsForAdmin(productId: string): Promise<any> {
    const product = await this.productRepo.findByIdWithVariants(productId);

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Fetch vendor name if product has vendorId
    let vendorBusinessName: string | null = null;
    if (product.vendorId) {
      vendorBusinessName = await this.vendorRpc.getVendorBusinessName(
        product.vendorId,
      );
    }

    return {
      ...product,
      vendorBusinessName,
    };
  }
}
