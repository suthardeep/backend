import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductVariant } from '../entities/product-variant.entity';
import { Product } from '../entities/product.entity';
import { PricingHistory } from '../entities/pricing-history.entity';
import { CreateVariantsDto } from '../dto/create-variants.dto';
import { UpdateVariantDetailsDto } from '../dto/update-variant-details.dto';
import { BulkUpdateVariantDetailsDto } from '../dto/bulk-update-variant-details.dto';
import { UpdateVariantPricingDto } from '../dto/update-variant-pricing.dto';
import { SkuGeneratorService } from '../helpers/sku-generator.service';
import { PriceCalculatorService } from '../helpers/price-calculator.service';
import { ProductTransformerService } from '../helpers/product-transformer.service';
import { ProductRepository } from '../repositories/product.repository';
import { VariantRepository } from '../repositories/variant.repository';

/**
 * Product Variant Service
 *
 * Responsibility: Handle all product variant operations (create, update, pricing)
 * Extracted from: product.service.ts (lines 448-845, 1445-1474)
 */

@Injectable()
export class ProductVariantService {
  constructor(
    @InjectRepository(ProductVariant)
    private readonly variantRepository: Repository<ProductVariant>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(PricingHistory)
    private readonly pricingHistoryRepository: Repository<PricingHistory>,
    private readonly variantRepo: VariantRepository,
    private readonly productRepo: ProductRepository,
    private readonly skuGenerator: SkuGeneratorService,
    private readonly priceCalculator: PriceCalculatorService,
    private readonly productTransformer: ProductTransformerService,
  ) {}

  /**
   * Create product variants (Step 3)
   * Extracted from: product.service.ts:448-527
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
        aavakSku = this.skuGenerator.generateAavakSku(productId, variantDto);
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
    await this.productTransformer.recalculateDenormalizedFields(productId);

    return savedVariants;
  }

  /**
   * Update variant details (Step 3B)
   * Extracted from: product.service.ts:532-589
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
   * Extracted from: product.service.ts:594-613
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
   * Update variant pricing (Step 4 - Bulk)
   * Extracted from: product.service.ts:708-845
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
      const breakdown = this.priceCalculator.calculatePriceBreakdown({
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
    await this.productTransformer.recalculateDenormalizedFields(
      firstVariant.productId,
    );

    return {
      variantsUpdated: updatedVariants.length,
      variants: updatedVariants,
    };
  }

  /**
   * Get pricing history for a variant
   * Extracted from: product.service.ts:1469-1474
   */
  async getVariantPricingHistory(variantId: string): Promise<PricingHistory[]> {
    return this.pricingHistoryRepository.find({
      where: { variantId },
      order: { changedAt: 'DESC' },
    });
  }

  /**
   * Log pricing change to history
   * Extracted from: product.service.ts:1445-1464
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
}
