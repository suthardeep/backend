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
     * Get product by ID
     */
    async getProductById(id: string): Promise<Product> {
        const product = await this.productRepository.findOne({ where: { id } });

        if (!product) {
            throw new NotFoundException('Product not found');
        }

        return product;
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
}
