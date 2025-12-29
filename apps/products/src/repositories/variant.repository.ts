import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductVariant } from '../entities/product-variant.entity';

/**
 * Variant Repository
 *
 * Responsibility: Handle all product variant database queries
 * Extracted from: product.service.ts (scattered variant queries)
 */

export interface PriceRange {
  lowestPrice: number;
  highestPrice: number;
}

@Injectable()
export class VariantRepository {
  constructor(
    @InjectRepository(ProductVariant)
    private readonly repository: Repository<ProductVariant>,
  ) {}

  /**
   * Find all variants for a product
   */
  async findByProductId(productId: string): Promise<ProductVariant[]> {
    return this.repository.find({
      where: { productId },
      order: { createdAt: 'ASC' },
    });
  }

  /**
   * Find active variants for a product
   */
  async findActiveByProductId(productId: string): Promise<ProductVariant[]> {
    return this.repository.find({
      where: { productId, isActive: true },
      order: { createdAt: 'ASC' },
    });
  }

  /**
   * Calculate product price range from variants
   * Used in: recalculateDenormalizedFields
   */
  async calculateProductPriceRange(productId: string): Promise<PriceRange> {
    const variants = await this.repository.find({
      where: { productId, isActive: true },
    });

    if (variants.length === 0) {
      return { lowestPrice: 0, highestPrice: 0 };
    }

    const prices = variants
      .map((v) => v.sellingPrice)
      .filter((price) => price !== null && price !== undefined);

    if (prices.length === 0) {
      return { lowestPrice: 0, highestPrice: 0 };
    }

    return {
      lowestPrice: Math.min(...prices),
      highestPrice: Math.max(...prices),
    };
  }

  /**
   * Calculate total stock across all variants
   * Used in: recalculateDenormalizedFields
   */
  async calculateTotalStock(productId: string): Promise<number> {
    const variants = await this.repository.find({
      where: { productId, isActive: true },
    });

    return variants.reduce((sum, v) => sum + (v.quantity || 0), 0);
  }

  /**
   * Find variant by AAVAK SKU
   */
  async findByAavakSku(aavakSku: string): Promise<ProductVariant | null> {
    return this.repository.findOne({
      where: { aavakSku },
    });
  }

  /**
   * Find variant by ID
   */
  async findById(variantId: string): Promise<ProductVariant | null> {
    return this.repository.findOne({
      where: { id: variantId },
    });
  }

  /**
   * Save variant
   */
  async save(variant: ProductVariant): Promise<ProductVariant> {
    return this.repository.save(variant);
  }

  /**
   * Save multiple variants (bulk)
   */
  async saveMany(variants: ProductVariant[]): Promise<ProductVariant[]> {
    return this.repository.save(variants);
  }

  /**
   * Create variant
   */
  create(variantData: Partial<ProductVariant>): ProductVariant {
    return this.repository.create(variantData);
  }

  /**
   * Create multiple variants (bulk)
   */
  createMany(variantsData: Partial<ProductVariant>[]): ProductVariant[] {
    return this.repository.create(variantsData);
  }

  /**
   * Check if variant exists by ID
   */
  async exists(variantId: string): Promise<boolean> {
    const count = await this.repository.count({
      where: { id: variantId },
    });
    return count > 0;
  }

  /**
   * Count variants for a product
   */
  async countByProductId(productId: string): Promise<number> {
    return this.repository.count({
      where: { productId },
    });
  }
}
