import {
    Injectable,
    NotFoundException,
    BadRequestException,
    ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../entities/product.entity';
import { CreateProductDto } from '../dto/create-product.dto';
import { UpdateBasicDetailsDto } from '../dto/update-basic-details.dto';

@Injectable()
export class ProductService {
    constructor(
        @InjectRepository(Product)
        private productRepository: Repository<Product>,
    ) { }

    /**
     * Create product (vendor or admin)
     */
    async createProduct(
        dto: CreateProductDto,
        creatorId: string,
        creatorType: 'vendor' | 'admin',
    ): Promise<Product> {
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

        // Create product
        const productData: Partial<Product> = {
            name: dto.name,
            categoryId: dto.categoryId,
            externalSku: dto.externalSku,
            hasVariants: dto.hasVariants,
            hasBrand: dto.hasBrand,
            brandName: dto.brandName,
            createdBy: creatorType,
            status: 'draft',
        };

        if (creatorType === 'vendor') {
            productData.vendorId = creatorId;
        } else {
            productData.createdByAdminId = creatorId;
        }

        const product = this.productRepository.create(productData);
        return this.productRepository.save(product);
    }

    /**
     * Update basic details (Step 2)
     */
    async updateBasicDetails(
        productId: string,
        dto: UpdateBasicDetailsDto,
        vendorId: string,
    ): Promise<Product> {
        const product = await this.productRepository.findOne({
            where: { id: productId },
        });

        if (!product) {
            throw new NotFoundException('Product not found');
        }

        // Verify ownership (vendor can only update their own products)
        if (product.vendorId !== vendorId) {
            throw new BadRequestException('You can only update your own products');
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

        return this.productRepository.save(product);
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
        data: Product[];
        meta: any;
    }> {
        const page = filters.page || 1;
        const pageSize = Math.min(filters.pageSize || 20, 100);
        const skip = (page - 1) * pageSize;

        const queryBuilder = this.productRepository.createQueryBuilder('product');

        // Filter by user type
        if (filters.userType === 'vendor') {
            queryBuilder.andWhere('product.vendorId = :userId', { userId: filters.userId });
        } else if (filters.userType === 'admin') {
            queryBuilder.andWhere('product.createdByAdminId = :userId', { userId: filters.userId });
        }

        // Search filter
        if (filters.search) {
            queryBuilder.andWhere(
                '(product.name LIKE :search OR product.sku LIKE :search)',
                { search: `%${filters.search}%` },
            );
        }

        // Status filter
        if (filters.status) {
            queryBuilder.andWhere('product.status = :status', { status: filters.status });
        }

        // Get total count
        const totalRows = await queryBuilder.getCount();

        // Apply pagination and get results
        const products = await queryBuilder
            .orderBy('product.createdAt', 'DESC')
            .skip(skip)
            .take(pageSize)
            .getMany();

        // Calculate pagination metadata
        const totalPages = Math.ceil(totalRows / pageSize);

        return {
            data: products,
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
    async getProductById(productId: string, userId: string): Promise<Product> {
        const product = await this.productRepository.findOne({
            where: { id: productId },
        });

        if (!product) {
            throw new NotFoundException('Product not found');
        }

        // Verify ownership (vendor can only view their own products, admin can view their own)
        const isOwner = product.vendorId === userId || product.createdByAdminId === userId;

        if (!isOwner) {
            throw new BadRequestException('You do not have access to this product');
        }

        return product;
    }
}
