import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../entities/product.entity';
import { ProductVariant } from '../entities/product-variant.entity';

/**
 * Product Transformer Service
 *
 * Responsibility: Transform product data and handle denormalized field calculations
 * Extracted from: product.service.ts (lines 77-80, 851-890)
 */

export interface CategoryInfo {
  id: string;
  name: string;
  // ... other category fields
}

export interface CategoryExtractionResult {
  categoryId: string;
  categoryPath: string[];
  categories: CategoryInfo[];
}

@Injectable()
export class ProductTransformerService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductVariant)
    private readonly variantRepository: Repository<ProductVariant>,
  ) {}

  /**
   * Extract category data from categories array for denormalization
   * Extracted from: product.service.ts:77-80
   */
  extractCategoryData(categories: CategoryInfo[]): CategoryExtractionResult {
    const categoryPath = categories.map((cat) => cat.name); // ["Electronics", "Smartphones"] - for UI breadcrumbs
    const categoryId = categories[categories.length - 1].id; // Last category ID - for queries/joins
    const categoriesData = categories.map((cat) => ({ ...cat })); // Deep clone to avoid reference issues

    return {
      categoryId,
      categoryPath,
      categories: categoriesData,
    };
  }

  /**
   * Recalculate denormalized fields on Product from variants
   * Called after variant creation/update/pricing changes
   * Extracted from: product.service.ts:851-890
   */
  async recalculateDenormalizedFields(productId: string): Promise<void> {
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
}
