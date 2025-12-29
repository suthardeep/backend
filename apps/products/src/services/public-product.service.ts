import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Product } from '../entities/product.entity';
import { ProductVariant } from '../entities/product-variant.entity';
import { ProductReview } from '../entities/product-review.entity';
import {
  PublicProductListQueryDto,
  SortByEnum,
} from '../dto/public-product-list-query.dto';
import { ProductStatus } from '../../../../common/src/enums/product-status.enum';

@Injectable()
export class PublicProductService {
  constructor(
    @InjectRepository(Product)
    private productRepository: Repository<Product>,
    @InjectRepository(ProductVariant)
    private variantRepository: Repository<ProductVariant>,
    @InjectRepository(ProductReview)
    private reviewRepository: Repository<ProductReview>,
  ) {}

  /**
   * Get public product listing with filters
   */
  async getProductList(query: PublicProductListQueryDto) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 100);
    const skip = (page - 1) * limit;

    // Build query
    const queryBuilder = this.productRepository
      .createQueryBuilder('product')
      .where('product.status = :status', { status: ProductStatus.ACTIVE });

    // Apply CMS filters
    this.applyCMSFilters(queryBuilder, query);

    // Apply variant filters (if any)
    if (this.hasVariantFilters(query)) {
      await this.applyVariantFilters(queryBuilder, query);
    }

    // Apply search
    if (query.search) {
      this.applySearch(queryBuilder, query.search);
    }

    // Apply sorting
    this.applySorting(queryBuilder, query);

    // Get total count
    const totalRows = await queryBuilder.getCount();

    // Apply pagination and get results
    const products = await queryBuilder.skip(skip).take(limit).getMany();

    // Transform response
    const data = products.map((product) => ({
      id: product.id,
      name: product.name,
      categoryId: product.categoryId,
      categoryPath: product.categoryPath,
      categories: product.categories,
      brandId: product.brandId,
      brandName: product.brandName,
      brandLogoUrl: product.brandLogoUrl,
      thumbnailUrl: product.mediaUrls?.[0] || null,
      minPrice: product.minPrice,
      maxPrice: product.maxPrice,
      avgRating: product.avgRating,
      reviewCount: product.reviewCount,
      soldCount: product.soldCount,
      hasVariants: product.hasVariants,
      tags: product.tags,
    }));

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalRows / limit);

    return {
      data,
      meta: {
        currentPage: page,
        pageSize: limit,
        totalPages,
        totalRows,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  /**
   * Get product details with variants
   */
  async getProductDetails(productId: string) {
    const product = await this.productRepository.findOne({
      where: {
        id: productId,
        status: ProductStatus.ACTIVE,
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Fetch active variants
    const variants = await this.variantRepository.find({
      where: {
        productId: product.id,
        isActive: true,
      },
    });

    // Increment view count (async, don't wait)
    this.productRepository
      .increment({ id: productId }, 'viewCount', 1)
      .catch(() => {
        // Ignore errors
      });

    return {
      ...product,
      variants: variants.map((v) => ({
        id: v.id,
        aavakSku: v.aavakSku,
        attributes: v.attributes,
        mrp: v.mrp,
        sellingPrice: v.sellingPrice,
        aavakCoinsPrice: v.aavakCoinsPrice,
        quantity: v.quantity,
        targetAge: v.targetAge,
        targetGender: v.targetGender,
        mediaUrls: v.mediaUrls,
        deliveryCharges: v.deliveryCharges,
        dimensions: v.dimensions,
      })),
    };
  }

  /**
   * Get product reviews
   */
  async getProductReviews(
    productId: string,
    options: {
      page: number;
      limit: number;
      rating?: number;
      verified?: boolean;
      sortBy: string;
    },
  ) {
    // Verify product exists
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const page = options.page;
    const limit = options.limit;
    const skip = (page - 1) * limit;

    // Build query
    const queryBuilder = this.reviewRepository
      .createQueryBuilder('review')
      .where('review.productId = :productId', { productId })
      .andWhere('review.isVisible = :isVisible', { isVisible: true });

    // Apply filters
    if (options.rating !== undefined) {
      queryBuilder.andWhere('review.rating = :rating', {
        rating: options.rating,
      });
    }

    if (options.verified !== undefined) {
      queryBuilder.andWhere('review.isVerified = :isVerified', {
        isVerified: options.verified,
      });
    }

    // Apply sorting
    if (options.sortBy === 'rating') {
      queryBuilder.orderBy('review.rating', 'DESC');
    } else {
      // Default: newest first
      queryBuilder.orderBy('review.createdAt', 'DESC');
    }

    // Get total count
    const totalRows = await queryBuilder.getCount();

    // Get reviews
    const reviews = await queryBuilder.skip(skip).take(limit).getMany();

    // Calculate rating distribution
    const ratingDistribution = await this.reviewRepository
      .createQueryBuilder('review')
      .select('review.rating', 'rating')
      .addSelect('COUNT(*)', 'count')
      .where('review.productId = :productId', { productId })
      .andWhere('review.isVisible = :isVisible', { isVisible: true })
      .groupBy('review.rating')
      .getRawMany();

    const distribution = {
      5: 0,
      4: 0,
      3: 0,
      2: 0,
      1: 0,
    };

    ratingDistribution.forEach((item) => {
      const ratingItem = item as {
        rating: string | number;
        count: string | number;
      };
      distribution[ratingItem.rating as keyof typeof distribution] = parseInt(
        String(ratingItem.count),
      );
    });

    const totalPages = Math.ceil(totalRows / limit);

    return {
      data: reviews.map((review) => ({
        id: review.id,
        customerId: review.customerId,
        rating: review.rating,
        comment: review.comment,
        mediaUrls: review.mediaUrls,
        isVerified: review.isVerified,
        createdAt: review.createdAt,
      })),
      meta: {
        currentPage: page,
        pageSize: limit,
        totalPages,
        totalRows,
        ratingDistribution: distribution,
      },
    };
  }

  /**
   * Apply CMS filters
   */
  private applyCMSFilters(
    queryBuilder: SelectQueryBuilder<Product>,
    query: PublicProductListQueryDto,
  ) {
    if (query.categoryId) {
      queryBuilder.andWhere('product.categoryId = :categoryId', {
        categoryId: query.categoryId,
      });
    }

    if (query.brandId) {
      queryBuilder.andWhere('product.brandId = :brandId', {
        brandId: query.brandId,
      });
    }

    if (query.priceMin !== undefined) {
      queryBuilder.andWhere('product.minPrice >= :priceMin', {
        priceMin: query.priceMin,
      });
    }

    if (query.priceMax !== undefined) {
      queryBuilder.andWhere('product.maxPrice <= :priceMax', {
        priceMax: query.priceMax,
      });
    }

    if (query.ratingMin !== undefined) {
      queryBuilder.andWhere('product.avgRating >= :ratingMin', {
        ratingMin: query.ratingMin,
      });
    }

    if (query.tags) {
      const tagArray = query.tags.split(',').map((t) => t.trim());
      const orConditions = tagArray
        .map(
          (_, index) => `JSON_CONTAINS(product.tags, JSON_QUOTE(:tag${index}))`,
        )
        .join(' OR ');
      const params = tagArray.reduce(
        (acc, tag, index) => {
          acc[`tag${index}`] = tag;
          return acc;
        },
        {} as Record<string, string>,
      );
      queryBuilder.andWhere(`(${orConditions})`, params);
    }
  }

  /**
   * Check if variant filters are present
   */
  private hasVariantFilters(query: PublicProductListQueryDto): boolean {
    return !!(
      query.size ||
      query.color ||
      query.targetAge ||
      query.targetGender
    );
  }

  /**
   * Apply variant filters
   */
  private async applyVariantFilters(
    queryBuilder: SelectQueryBuilder<Product>,
    query: PublicProductListQueryDto,
  ) {
    const variantQuery = this.variantRepository
      .createQueryBuilder('variant')
      .select('DISTINCT variant.productId')
      .where('variant.isActive = :isActive', { isActive: true });

    if (query.size) {
      variantQuery.andWhere(
        "JSON_EXTRACT(variant.attributes, '$.size') = :size",
        {
          size: query.size,
        },
      );
    }

    if (query.color) {
      variantQuery.andWhere(
        "JSON_EXTRACT(variant.attributes, '$.color') = :color",
        {
          color: query.color,
        },
      );
    }

    if (query.targetAge) {
      variantQuery.andWhere('variant.targetAge = :targetAge', {
        targetAge: query.targetAge,
      });
    }

    if (query.targetGender) {
      variantQuery.andWhere('variant.targetGender = :targetGender', {
        targetGender: query.targetGender,
      });
    }

    const productIds = await variantQuery.getRawMany();
    const ids = productIds.map((row) => {
      const rawRow = row as { variant_productId: string };
      return rawRow.variant_productId;
    });

    if (ids.length > 0) {
      queryBuilder.andWhere('product.id IN (:...ids)', { ids });
    } else {
      // No products match variant filters
      queryBuilder.andWhere('1 = 0'); // Return empty result
    }
  }

  /**
   * Apply search
   */
  private applySearch(
    queryBuilder: SelectQueryBuilder<Product>,
    search: string,
  ) {
    const searchTerm = `%${search}%`;
    queryBuilder.andWhere(
      '(product.name LIKE :search OR product.description LIKE :search OR JSON_SEARCH(product.tags, "one", :search) IS NOT NULL)',
      { search: searchTerm },
    );
  }

  /**
   * Apply sorting
   */
  private applySorting(
    queryBuilder: SelectQueryBuilder<Product>,
    query: PublicProductListQueryDto,
  ) {
    const sortBy = query.sortBy || SortByEnum.NEWEST;
    const sortOrder = (query.sortOrder || 'DESC').toUpperCase() as
      | 'ASC'
      | 'DESC';

    switch (sortBy) {
      case SortByEnum.PRICE:
        queryBuilder.orderBy('product.minPrice', sortOrder);
        break;
      case SortByEnum.RATING:
        queryBuilder.orderBy('product.avgRating', sortOrder);
        break;
      case SortByEnum.POPULARITY:
        queryBuilder.orderBy('product.soldCount', sortOrder);
        break;
      case SortByEnum.NEWEST:
      default:
        queryBuilder.orderBy('product.createdAt', sortOrder);
        break;
    }
  }
}
