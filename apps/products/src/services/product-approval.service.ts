import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../entities/product.entity';
import { ProductVariant } from '../entities/product-variant.entity';
import { ProductStatus } from '../../../../common/src/enums/product-status.enum';
import { ProductRepository } from '../repositories/product.repository';

/**
 * Product Approval Service
 *
 * Responsibility: Handle product approval workflow
 * Extracted from: product.service.ts (lines 929-1405)
 */

@Injectable()
export class ProductApprovalService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductVariant)
    private readonly variantRepository: Repository<ProductVariant>,
    private readonly productRepo: ProductRepository,
  ) {}

  /**
   * Submit product for verification
   * Validates that all required steps are complete
   * Extracted from: product.service.ts:929-1010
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
   * Approve product (Admin only)
   * Extracted from: product.service.ts:1244-1290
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
   * Extracted from: product.service.ts:1295-1341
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
   * Extracted from: product.service.ts:1346-1373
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
   * Extracted from: product.service.ts:1378-1405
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
}
