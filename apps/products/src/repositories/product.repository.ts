import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../entities/product.entity';

/**
 * Product Repository
 *
 * Responsibility: Handle all complex product database queries
 * Extracted from: product.service.ts (getMyProducts, listProductsForAdmin)
 */

export interface VendorProductFilters {
  userId: string;
  userType: 'vendor' | 'admin';
  search?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface AdminProductFilters {
  search?: string;
  status?: string;
  categoryId?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}

export interface PaginatedResult<T> {
  data: T[];
  totalRows: number;
}

@Injectable()
export class ProductRepository {
  constructor(
    @InjectRepository(Product)
    private readonly repository: Repository<Product>,
  ) {}

  /**
   * Find products by vendor/admin with filters and pagination
   * Extracted from: product.service.ts:237-303 (getMyProducts)
   */
  async findByVendorWithFilters(
    filters: VendorProductFilters,
  ): Promise<PaginatedResult<Product>> {
    const page = filters.page || 1;
    const pageSize = Math.min(filters.pageSize || 20, 100);
    const skip = (page - 1) * pageSize;

    const queryBuilder = this.repository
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
    const data = await queryBuilder
      .orderBy('product.createdAt', 'DESC')
      .skip(skip)
      .take(pageSize)
      .getMany();

    return { data, totalRows };
  }

  /**
   * Find products for admin with advanced filters
   * Extracted from: product.service.ts:1015-1101 (listProductsForAdmin)
   */
  async findForAdminWithFilters(
    filters: AdminProductFilters,
  ): Promise<PaginatedResult<Product>> {
    const page = filters.page || 1;
    const pageSize = Math.min(filters.pageSize || 20, 100);
    const skip = (page - 1) * pageSize;

    const queryBuilder = this.repository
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
    const data = await queryBuilder
      .orderBy('product.updatedAt', 'DESC')
      .skip(skip)
      .take(pageSize)
      .getMany();

    return { data, totalRows };
  }

  /**
   * Find product by ID with variants
   */
  async findByIdWithVariants(productId: string): Promise<Product | null> {
    return this.repository.findOne({
      where: { id: productId },
      relations: ['variants'],
    });
  }

  /**
   * Find product by external SKU for a specific vendor
   */
  async findByExternalSku(
    vendorId: string,
    externalSku: string,
  ): Promise<Product | null> {
    return this.repository.findOne({
      where: {
        vendorId,
        externalSku,
      },
    });
  }

  /**
   * Find product by ID (simple)
   */
  async findById(productId: string): Promise<Product | null> {
    return this.repository.findOne({
      where: { id: productId },
    });
  }

  /**
   * Save product
   */
  async save(product: Product): Promise<Product> {
    return this.repository.save(product);
  }

  /**
   * Create product
   */
  create(productData: Partial<Product>): Product {
    return this.repository.create(productData);
  }
}
