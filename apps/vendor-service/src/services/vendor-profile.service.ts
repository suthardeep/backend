import {
  Injectable,
  BadRequestException,
  NotFoundException,
  HttpException,
  InternalServerErrorException,
  ConflictException,
  Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';
import { Vendor } from '../entities/vendor.entity';
import { VendorDetails } from '../entities/vendor-details.entity';
import { VendorBrand } from '../entities/vendor-brand.entity';
import { VendorBrandCategory } from '../entities/vendor-brand-category.entity';
import { CreateVendorProfileDto } from '../dto/create-vendor-profile.dto';
import { CreateBusinessDetailsDto } from '../dto/create-business-details.dto';
import { CreateBrandDetailsDto } from '../dto/create-brand-details.dto';
import { CreateBankDetailsDto } from '../dto/create-bank-details.dto';
import { EmailOtpVerification } from '../entities/email-otp-verification.entity';
import { VendorProfileResponseDto } from '../dto/vendor-profile-response.dto';
import {
  VendorListItemDto,
  VendorVerificationResponseDto,
  VendorRejectionResponseDto,
} from '../dto/vendor-admin-response.dto';
import {
  PaginationMetaDto,
  PaginatedResponseDto,
} from '../../../../common/src/dto/pagination-response.dto';
import { PaginationQueryDto } from '../../../../common/src/dto/pagination-query.dto';
import { PaginationHelper } from '../../../../common/src/helpers/pagination.helper';
import {
  mapDtoToBrandEntity,
  mapBrandToMyBrandsResponse,
} from '../utils/brand-mapper.util';

export interface OnboardingStep {
  step: number;
  name: string;
  description: string;
  completed: boolean;
  required: boolean;
  missingRequirements: string[];
  completedAt?: Date;
}

@Injectable()
export class VendorProfileService {
  constructor(
    @InjectRepository(Vendor)
    private vendorRepository: Repository<Vendor>,

    @InjectRepository(VendorDetails)
    private vendorDetailsRepository: Repository<VendorDetails>,

    @InjectRepository(EmailOtpVerification)
    private emailOtpRepository: Repository<EmailOtpVerification>,

    @InjectRepository(VendorBrand)
    private vendorBrandRepository: Repository<VendorBrand>,

    @InjectRepository(VendorBrandCategory)
    private vendorBrandCategoryRepository: Repository<VendorBrandCategory>,

    @Inject('CATEGORY_SERVICE')
    private categoryClient: ClientProxy,

    private dataSource: DataSource,
  ) {}

  /**
   * Centralized helper to fetch vendor with details and validate existence
   * @throws BadRequestException if vendor or details not found
   */
  private async fetchVendorWithDetails(vendorId: string): Promise<Vendor> {
    const vendor = await this.vendorRepository.findOne({
      where: { id: vendorId },
      relations: ['details'],
    });

    if (!vendor) {
      throw new BadRequestException(
        'Vendor profile not found. Please create profile first.',
      );
    }

    if (!vendor.details) {
      throw new BadRequestException(
        'Vendor details not found. Please contact support.',
      );
    }

    return vendor;
  }

  /**
   * Centralized helper to refetch vendor and return mapped response
   * @throws NotFoundException if vendor not found after update
   */
  private async refetchAndMapResponse(
    vendorId: string,
    keycloakUserId: string,
  ): Promise<VendorProfileResponseDto> {
    const updatedVendor = await this.vendorRepository.findOne({
      where: { id: vendorId },
      relations: ['details'],
    });

    if (!updatedVendor) {
      throw new NotFoundException('Failed to retrieve updated vendor profile');
    }

    return this.mapVendorToResponse(updatedVendor, keycloakUserId);
  }

  async createVendorProfile(
    vendorId: string, // vendor.id from JWT sub
    profileData: CreateVendorProfileDto,
  ): Promise<VendorProfileResponseDto> {
    try {
      // Find existing vendor by id from JWT
      const existingVendor = await this.vendorRepository.findOne({
        where: { id: vendorId },
        relations: ['details'],
      });

      // If vendor exists and profile is already complete, throw error
      if (
        existingVendor &&
        existingVendor.fullName &&
        existingVendor.details?.acceptedTC
      ) {
        throw new ConflictException('Vendor profile already exists');
      }

      // Check if email has been verified via OTP
      const isEmailPreVerified = profileData.email
        ? await this.checkEmailVerificationStatus(profileData.email)
        : false;

      let vendor: Vendor;

      if (existingVendor) {
        // Update existing vendor profile
        vendor = await this.dataSource.transaction(async (manager) => {
          existingVendor.email = profileData.email;
          existingVendor.fullName = profileData.fullName;
          existingVendor.emailIsVerified = isEmailPreVerified;

          const savedVendor = await manager.save(existingVendor);

          // Update or create VendorDetails
          if (existingVendor.details) {
            existingVendor.details.acceptedTC = profileData.acceptedTC;
            await manager.save(existingVendor.details);
          } else {
            const vendorDetails = manager.create(VendorDetails, {
              vendorId: savedVendor.id,
              acceptedTC: profileData.acceptedTC,
              onboardingStep: 1,
              isCompleted: false,
              verificationStatus: 'pending',
              isActive: true,
            });
            const savedDetails = await manager.save(vendorDetails);
            savedVendor.details = savedDetails;
          }

          return savedVendor;
        });
      } else {
        // Create new vendor profile
        vendor = await this.dataSource.transaction(async (manager) => {
          const newVendor = manager.create(Vendor, {
            keycloakUserId: vendorId, // Set keycloakUserId field to vendor.id
            email: profileData.email,
            fullName: profileData.fullName,
            mobileIsVerified: false,
            emailIsVerified: isEmailPreVerified,
          });
          const savedVendor = await manager.save(newVendor);

          // Create VendorDetails (business data)
          const vendorDetails = manager.create(VendorDetails, {
            vendorId: savedVendor.id,
            acceptedTC: profileData.acceptedTC,
            onboardingStep: 1,
            isCompleted: false,
            verificationStatus: 'pending',
            isActive: true,
          });
          const savedDetails = await manager.save(vendorDetails);

          savedVendor.details = savedDetails;
          return savedVendor;
        });
      }

      // Refetch vendor from database to ensure we return correct persisted data
      const vendorFromDb = await this.vendorRepository.findOne({
        where: { id: vendor.id },
        relations: ['details'],
      });

      if (!vendorFromDb) {
        throw new NotFoundException(
          'Failed to retrieve created vendor profile',
        );
      }

      // Use centralized mapper
      return this.mapVendorToResponse(vendorFromDb, vendorId);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new InternalServerErrorException(
        'Failed to create vendor profile: ' + message,
      );
    }
  }

  async createBrandDetails(
    vendorId: string, // vendor.id from JWT sub
    brandData: CreateBrandDetailsDto,
  ): Promise<VendorProfileResponseDto> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Use centralized helper to fetch and validate vendor
      const vendor = await this.fetchVendorWithDetails(vendorId);

      // Validate brand document URLs and brand logo
      brandData.brands.forEach((brand) => {
        // Validate grouped brand documents
        if (brand.brandDocuments && brand.brandDocuments.length > 0) {
          brand.brandDocuments.forEach((group) => {
            const hasValidUrls = group.documents.every((doc) =>
              this.isValidS3Url(doc.url),
            );
            if (!hasValidUrls) {
              throw new BadRequestException(
                `Brand "${brand.brandName}" has invalid document URLs in group "${group.groupName}"`,
              );
            }
          });
        }

        // Validate brand logo URL if provided
        if (brand.brandLogo && !this.isValidS3Url(brand.brandLogo)) {
          throw new BadRequestException(
            `Brand "${brand.brandName}" has invalid logo URL`,
          );
        }
      });

      // ===== DUAL WRITE PATTERN =====
      // 1. Delete existing brands from normalized tables (replace operation)
      await queryRunner.manager.delete(VendorBrand, { vendorId });

      // 2. Insert new brands into normalized tables
      for (const brandDto of brandData.brands) {
        // Create brand entity
        const brandEntity = mapDtoToBrandEntity(vendorId, brandDto);
        const savedBrand = await queryRunner.manager.save(
          VendorBrand,
          brandEntity,
        );

        // Create brand-category relationships
        for (const categoryId of brandDto.selectedCategoryIds) {
          await queryRunner.manager.save(VendorBrandCategory, {
            brandId: savedBrand.id,
            categoryId,
          });
        }
      }

      // 3. ALSO update JSON column (for backward compatibility during migration)
      vendor.details.brands = brandData.brands.map((brand) => ({
        brandName: brand.brandName,
        natureOfBusiness: brand.natureOfBusiness,
        selectedCategoryIds: brand.selectedCategoryIds,
        website: brand.website,
        socialMedia: brand.socialMedia,
        brandDocuments: brand.brandDocuments, // Grouped documents structure
        brandLogo: brand.brandLogo,
      }));
      vendor.details.onboardingStep = Math.max(
        vendor.details.onboardingStep,
        3,
      );

      await queryRunner.manager.save(vendor.details);

      await queryRunner.commitTransaction();

      // Use centralized helper to refetch and map response
      return this.refetchAndMapResponse(vendor.id, vendorId);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (error instanceof HttpException) {
        throw error;
      }
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new InternalServerErrorException(
        'Failed to update brand details: ' + message,
      );
    } finally {
      await queryRunner.release();
    }
  }

  async createBankDetails(
    vendorId: string, // vendor.id from JWT sub
    bankData: CreateBankDetailsDto,
  ): Promise<VendorProfileResponseDto> {
    try {
      // Use centralized helper to fetch and validate vendor
      const vendor = await this.fetchVendorWithDetails(vendorId);

      // Validate required bank proof document S3 URL
      if (!this.isValidS3Url(bankData.bankProof)) {
        throw new BadRequestException(
          'Bank proof document must have a valid S3 URL',
        );
      }

      // Update bank details (Step 4)
      vendor.details.accountNumber = bankData.accountNumber;
      vendor.details.ifscCode = bankData.ifscCode;
      vendor.details.accountHolderName = bankData.accountHolderName;
      vendor.details.bankProofDocumentUrl = bankData.bankProof;
      vendor.details.onboardingStep = Math.max(
        vendor.details.onboardingStep,
        4,
      );

      await this.vendorDetailsRepository.save(vendor.details);

      // Use centralized helper to refetch and map response
      return this.refetchAndMapResponse(vendor.id, vendorId);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new InternalServerErrorException(
        'Failed to update bank details: ' + message,
      );
    }
  }

  async createBusinessDetails(
    vendorId: string, // vendor.id from JWT sub
    businessData: CreateBusinessDetailsDto,
  ): Promise<VendorProfileResponseDto> {
    try {
      // Use centralized helper to fetch and validate vendor
      const vendor = await this.fetchVendorWithDetails(vendorId);

      // Update business details (Step 2)
      vendor.details.businessName = businessData.businessDetails.name;
      vendor.details.businessAddress = {
        street: businessData.businessDetails.addressLine1,
        addressLine2: businessData.businessDetails.addressLine2,
        city: businessData.businessDetails.city,
        state: businessData.businessDetails.state,
        pincode: businessData.businessDetails.pinCode,
      };
      vendor.details.authorisedPersonDetails =
        businessData.authorisedPersonDetails;
      vendor.details.selfDeclared = businessData.selfDeclared;

      // Validate required documents (S3 URLs)
      const documentUrls = [
        businessData.businessDetails.panCard,
        businessData.businessDetails.registrationCertificate,
        businessData.authorisedPersonDetails.panCard,
        businessData.authorisedPersonDetails.aadharCard,
      ];

      if (businessData.gstNumber && businessData.gstCertificate) {
        documentUrls.push(businessData.gstCertificate);
      }

      // Validate S3 URLs are provided
      const hasValidUrls = documentUrls.every(
        (url: string) => url && this.isValidS3Url(url),
      );
      if (!hasValidUrls) {
        throw new BadRequestException('All documents must have valid S3 URLs');
      }

      // Handle GST conditional logic
      if (businessData.gstNumber) {
        vendor.details.gstNumber = businessData.gstNumber;
        vendor.details.hasGST = true;
        vendor.details.selfDeclared = false;
        vendor.details.gstCertificate = businessData.gstCertificate;
      } else if (businessData.selfDeclared) {
        vendor.details.hasGST = false;
        vendor.details.gstNumber = undefined;
        vendor.details.gstCertificate = undefined;
      }

      // Store S3 URLs directly
      vendor.details.panCardDocumentUrl = businessData.businessDetails.panCard;
      vendor.details.businessCertificateUrl =
        businessData.businessDetails.registrationCertificate;
      vendor.details.authorizedPersonPanCardUrl =
        businessData.authorisedPersonDetails.panCard;
      vendor.details.authorizedPersonAadharCardUrl =
        businessData.authorisedPersonDetails.aadharCard;

      vendor.details.onboardingStep = Math.max(
        vendor.details.onboardingStep,
        2,
      );

      await this.vendorDetailsRepository.save(vendor.details);

      // Refetch vendor with relations to ensure fresh data
      const updatedVendor = await this.vendorRepository.findOne({
        where: { id: vendor.id },
        relations: ['details'],
      });

      if (!updatedVendor) {
        throw new NotFoundException(
          'Failed to retrieve updated vendor profile',
        );
      }

      // Use centralized mapper
      return this.mapVendorToResponse(updatedVendor, vendorId);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new InternalServerErrorException(
        'Failed to update business details: ' + message,
      );
    }
  }

  async getVendorProfile(vendorId: string): Promise<VendorProfileResponseDto> {
    console.log(
      `🔍 [VendorProfileService] Fetching vendor profile: ${vendorId}`,
    );

    try {
      // 1. Fetch vendor with details
      const vendorProfile = await this.vendorRepository.findOne({
        where: { id: vendorId },
        relations: ['details'],
      });

      if (!vendorProfile) {
        throw new NotFoundException('Vendor not found');
      }

      console.log(
        `✅ [VendorProfileService] Vendor found: ${vendorProfile.email}`,
      );
      console.log(
        `📦 [VendorProfileService] Brands count: ${vendorProfile.details?.brands?.length || 0}`,
      );

      // 2. Extract all unique category IDs from all brands
      const allCategoryIds =
        vendorProfile.details?.brands?.flatMap(
          (brand) => brand.selectedCategoryIds || [],
        ) || [];

      const uniqueCategoryIds = [...new Set(allCategoryIds)];
      console.log(
        `🏷️  [VendorProfileService] Unique category IDs to fetch: ${uniqueCategoryIds.length}`,
        uniqueCategoryIds,
      );

      // 3. Fetch category details via RabbitMQ RPC (if any IDs exist)
      let categories: Array<{ id: string; name: string; image?: string }> = [];

      if (uniqueCategoryIds.length > 0) {
        try {
          console.log(
            `🐰 [VendorProfileService] Sending RPC request to CATEGORY_SERVICE...`,
          );

          const categoryResponse = await firstValueFrom<unknown>(
            this.categoryClient
              .send('get-categories-by-ids', {
                ids: uniqueCategoryIds,
              })
              .pipe(timeout(5000)), // 5 second timeout
          );
          categories = categoryResponse as Array<{
            id: string;
            name: string;
            image?: string;
          }>;

          console.log(
            `✅ [VendorProfileService] Received ${categories.length} categories from RPC`,
            categories,
          );
        } catch (error) {
          const message =
            error instanceof Error ? error.message : 'Unknown error';
          console.error(`[VendorProfileService] RPC call failed:`, message);
          // Fallback: Return IDs with placeholder names
          categories = uniqueCategoryIds.map((id) => ({
            id,
            name: 'Unknown (RPC failed)',
            image: undefined,
          }));
        }
      } else {
        console.log(`[VendorProfileService] No category IDs to fetch`);
      }

      // 4. Create category lookup map
      const categoryMap = new Map(categories.map((cat) => [cat.id, cat]));

      // 5. Enrich brands with full category details
      if (vendorProfile.details?.brands) {
        vendorProfile.details.brands = vendorProfile.details.brands.map(
          (brand) => {
            const selectedCategories = (brand.selectedCategoryIds || [])
              .map((id) => categoryMap.get(id))
              .filter(Boolean); // Remove undefined values

            console.log(
              `🎨 [VendorProfileService] Brand "${brand.brandName}" enriched with ${selectedCategories.length} categories`,
            );

            return {
              ...brand,
              selectedCategories, // Add enriched categories
            };
          },
        );
      }

      console.log(
        `🎉 [VendorProfileService] Returning enriched vendor profile`,
      );

      // Use centralized mapper
      return this.mapVendorToResponse(
        vendorProfile,
        vendorProfile.keycloakUserId,
      );
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new InternalServerErrorException(
        'Failed to get vendor profile: ' + message,
      );
    }
  }

  /**
   * Get vendor's registered brands (id, name, logo, categories)
   * Now reads from normalized vendor_brands table with real UUIDs
   */
  async getMyBrands(vendorId: string) {
    try {
      const vendor = await this.vendorRepository.findOne({
        where: { id: vendorId },
        relations: ['details'],
      });

      if (!vendor) {
        throw new NotFoundException('Vendor not found');
      }

      if (!vendor.details) {
        throw new NotFoundException('Vendor details not found');
      }

      // Read from normalized tables (NEW)
      const brands = await this.vendorBrandRepository.find({
        where: { vendorId, isActive: true },
      });

      // Fetch categories for each brand
      const brandsWithCategories = await Promise.all(
        brands.map(async (brand) => {
          const categories = await this.vendorBrandCategoryRepository.find({
            where: { brandId: brand.id },
          });
          return {
            ...brand,
            categories,
          };
        }),
      );

      // Map to response format using mapper utility
      const brandsData = brandsWithCategories.map((brand) =>
        mapBrandToMyBrandsResponse(brand),
      );

      return {
        brands: brandsData,
        totalBrands: brandsData.length,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new InternalServerErrorException(
        'Failed to get vendor brands: ' + message,
      );
    }
  }

  async submitForVerification(
    vendorId: string, // vendor.id from JWT sub
    notes?: string,
  ): Promise<VendorProfileResponseDto> {
    try {
      const vendor = await this.vendorRepository.findOne({
        where: { id: vendorId },
        relations: ['details'],
      });

      if (!vendor) {
        throw new NotFoundException('Vendor profile not found');
      }

      if (!vendor.details) {
        throw new NotFoundException(
          'Vendor details not found. Please contact support.',
        );
      }

      // Check if all required steps are complete
      const onboardingStatus = this.calculateOnboardingStatus(vendor);

      // Check if steps 1-4 are completed (everything except verification)
      const requiredStepsCompleted = onboardingStatus.steps
        .slice(0, 4) // Steps 1-4
        .every((step) => step.completed);

      if (!requiredStepsCompleted) {
        throw new BadRequestException(
          'Please complete all required steps before submitting for verification',
        );
      }

      // Update vendor with submission details
      vendor.details.verificationStatus = 'under_review';
      vendor.details.submittedForVerificationAt = new Date();
      vendor.details.verificationNotes = notes;
      vendor.details.onboardingStep = Math.max(
        vendor.details.onboardingStep,
        5,
      );

      await this.vendorDetailsRepository.save(vendor.details);

      // Use centralized helper to refetch and map response
      return this.refetchAndMapResponse(vendor.id, vendorId);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new InternalServerErrorException(
        'Failed to submit for verification: ' + message,
      );
    }
  }

  async listVendors(filters: {
    search?: string;
    status?: string;
    verificationStatus?: string;
    onboardingStep?: number;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{ data: VendorListItemDto[]; meta: PaginationMetaDto }> {
    try {
      const page = filters.page || 1;
      const pageSize = Math.min(filters.pageSize || 20, 100); // Max 100 items per page
      const skip = (page - 1) * pageSize;

      // Build query with QueryBuilder for complex filtering
      const queryBuilder = this.vendorRepository
        .createQueryBuilder('vendor')
        .leftJoinAndSelect('vendor.details', 'details');

      // Search filter (name, email, phone, business name)
      if (filters.search) {
        queryBuilder.andWhere(
          '(vendor.fullName LIKE :search OR vendor.email LIKE :search OR vendor.mobile LIKE :search OR details.businessName LIKE :search)',
          { search: `%${filters.search}%` },
        );
      }

      // Verification status filter
      if (filters.verificationStatus) {
        queryBuilder.andWhere(
          'details.verificationStatus = :verificationStatus',
          {
            verificationStatus: filters.verificationStatus,
          },
        );
      }

      // Active status filter
      if (filters.status === 'active') {
        queryBuilder.andWhere('details.isActive = :isActive', {
          isActive: true,
        });
      } else if (filters.status === 'inactive') {
        queryBuilder.andWhere('details.isActive = :isActive', {
          isActive: false,
        });
      }

      // Onboarding step filter
      if (filters.onboardingStep !== undefined) {
        queryBuilder.andWhere('details.onboardingStep = :onboardingStep', {
          onboardingStep: filters.onboardingStep,
        });
      }

      // Date range filter
      if (filters.dateFrom) {
        queryBuilder.andWhere('vendor.createdAt >= :dateFrom', {
          dateFrom: new Date(filters.dateFrom),
        });
      }
      if (filters.dateTo) {
        queryBuilder.andWhere('vendor.createdAt <= :dateTo', {
          dateTo: new Date(filters.dateTo),
        });
      }

      // Get total count
      const totalRows = await queryBuilder.getCount();

      // Apply pagination and get results
      const vendors = await queryBuilder
        .orderBy('vendor.createdAt', 'DESC')
        .skip(skip)
        .take(pageSize)
        .getMany();

      // Transform to response format
      const data = vendors.map((vendor) => ({
        id: vendor.id,
        keycloakUserId: vendor.keycloakUserId,
        fullName: vendor.fullName,
        email: vendor.email,
        mobile: vendor.mobile,
        businessName: vendor.details?.businessName,
        city: vendor.details?.businessAddress?.city,
        state: vendor.details?.businessAddress?.state,
        verificationStatus: vendor.details?.verificationStatus || 'pending',
        onboardingStep: vendor.details?.onboardingStep || 0,
        isCompleted: vendor.details?.isCompleted || false,
        isActive: vendor.details?.isActive || false,
        createdAt: vendor.createdAt,
        updatedAt: vendor.updatedAt,
      }));

      // Calculate pagination metadata
      const totalPages = Math.ceil(totalRows / pageSize);
      const currentRows = data.length;

      return {
        data,
        meta: {
          currentPage: page,
          pageSize,
          totalPages,
          currentRows,
          totalRows,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new InternalServerErrorException(
        'Failed to list vendors: ' + message,
      );
    }
  }

  /**
   * Verify vendor (for admin service)
   */
  async verifyVendor(
    vendorId: string,
    adminNotes: string | undefined,
    verifiedBy: string,
  ): Promise<VendorVerificationResponseDto> {
    try {
      const vendor = await this.vendorRepository.findOne({
        where: { id: vendorId },
        relations: ['details'],
      });

      if (!vendor) {
        throw new NotFoundException('Vendor not found');
      }

      if (!vendor.details) {
        throw new BadRequestException('Vendor details not found');
      }

      // Update verification status
      vendor.details.verificationStatus = 'verified';
      vendor.details.verificationNotes = adminNotes;
      vendor.details.isActive = true;
      vendor.details.rejectionReason = undefined;
      vendor.details.rejectionStep = undefined;
      vendor.details.lastRejectionAt = undefined;

      await this.vendorDetailsRepository.save(vendor.details);

      return {
        message: 'Vendor verified successfully',
        vendorId: vendor.id,
        verificationStatus: 'verified',
        verifiedBy,
        verifiedAt: new Date(),
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new InternalServerErrorException(
        'Failed to verify vendor: ' + message,
      );
    }
  }

  /**
   * Reject vendor (for admin service)
   */
  async rejectVendor(
    vendorId: string,
    rejectionReason: string,
    rejectedBy: string,
    rejectedFields?: string[],
  ): Promise<VendorRejectionResponseDto> {
    try {
      const vendor = await this.vendorRepository.findOne({
        where: { id: vendorId },
        relations: ['details'],
      });

      if (!vendor) {
        throw new NotFoundException('Vendor not found');
      }

      if (!vendor.details) {
        throw new BadRequestException('Vendor details not found');
      }

      const now = new Date();

      // Update rejection status
      vendor.details.verificationStatus = 'rejected';
      vendor.details.lastRejectionAt = now;
      vendor.details.isActive = false;

      // Store current rejection
      vendor.details.rejectionReason = {
        step: vendor.details.onboardingStep,
        reason: rejectionReason,
        failedField: rejectedFields?.join(', '),
        timestamp: now,
        rejectedBy,
      };

      // Add to rejection history
      const rejectionHistory = vendor.details.rejectionHistory || [];
      rejectionHistory.push({
        step: vendor.details.onboardingStep,
        reason: rejectionReason,
        timestamp: now,
        rejectedBy,
      });
      vendor.details.rejectionHistory = rejectionHistory;

      await this.vendorDetailsRepository.save(vendor.details);

      return {
        message: 'Vendor rejected successfully',
        vendorId: vendor.id,
        verificationStatus: 'rejected',
        rejectionReason,
        rejectedFields,
        rejectedBy,
        rejectedAt: now,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new InternalServerErrorException(
        'Failed to reject vendor: ' + message,
      );
    }
  }

  /**
   * List vendors for public access (simplified response)
   */
  async listVendorsPublic(filters: {
    search?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{
    data: Array<{ id: string; name: string; isActive: boolean }>;
    meta: PaginationMetaDto;
  }> {
    try {
      const page = filters.page || 1;
      const pageSize = Math.min(filters.pageSize || 20, 100);
      const skip = (page - 1) * pageSize;

      const queryBuilder = this.vendorRepository
        .createQueryBuilder('vendor')
        .leftJoinAndSelect('vendor.details', 'details');

      // Search filter (name only)
      if (filters.search) {
        queryBuilder.andWhere('vendor.fullName LIKE :search', {
          search: `%${filters.search}%`,
        });
      }

      // Get total count
      const totalRows = await queryBuilder.getCount();

      // Apply pagination and get results
      const vendors = await queryBuilder
        .orderBy('vendor.fullName', 'ASC')
        .skip(skip)
        .take(pageSize)
        .getMany();

      // Transform to simplified response
      const data = vendors.map((vendor) => ({
        id: vendor.id,
        name: vendor.fullName || 'Unknown',
        isActive: vendor.details?.isActive ?? false,
      }));

      // Calculate pagination metadata
      const totalPages = Math.ceil(totalRows / pageSize);
      const currentRows = data.length;

      return {
        data,
        meta: {
          currentPage: page,
          pageSize,
          totalPages,
          currentRows,
          totalRows,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new InternalServerErrorException(
        'Failed to list vendors: ' + message,
      );
    }
  }

  /**
   * Fragment mappers - organize related fields into logical groups
   * These are used internally for code organization while keeping API responses flat
   */

  private mapBusinessDetails(vendor: Vendor) {
    const details = vendor.details;
    return {
      gstNumber: details?.gstNumber,
      selfDeclared: details?.selfDeclared ?? false,
    };
  }

  private mapBusinessDetailsResponse(vendor: Vendor) {
    const details = vendor.details;
    if (!details?.businessAddress) return null;

    return {
      name: details.businessName || null,
      addressLine1: details.businessAddress.street || null,
      addressLine2: details.businessAddress.addressLine2 || null,
      pinCode: details.businessAddress.pincode || null,
      city: details.businessAddress.city || null,
      state: details.businessAddress.state || null,
      panCard: details.panCardDocumentUrl || null,
      registrationCertificate: details.businessCertificateUrl || null,
    };
  }

  private mapAuthorisedPersonDetails(vendor: Vendor) {
    const details = vendor.details;
    if (!details?.authorisedPersonDetails) return null;

    return {
      name: details.authorisedPersonDetails.name || null,
      mobileNumber: details.authorisedPersonDetails.mobileNumber || null,
      email: details.authorisedPersonDetails.email || null,
      panCard: details.authorizedPersonPanCardUrl || null,
      aadharCard: details.authorizedPersonAadharCardUrl || null,
    };
  }

  private mapBankDetails(vendor: Vendor) {
    const details = vendor.details;
    if (!details?.accountNumber) return null;

    return {
      accountNumber: details.accountNumber,
      ifscCode: details.ifscCode,
      accountHolderName: details.accountHolderName,
      bankProof: details.bankProofDocumentUrl,
    };
  }

  private mapDocumentUrls(vendor: Vendor) {
    const details = vendor.details;
    return {
      gstCertificate: details?.gstCertificate,
    };
  }

  private mapRejectionDetails(vendor: Vendor) {
    const details = vendor.details;
    return {
      rejectionStep: details?.rejectionStep,
      rejectionReason: details?.rejectionReason,
      rejectionHistory: details?.rejectionHistory,
      lastRejectionAt: details?.lastRejectionAt,
    };
  }

  /**
   * Map vendor entity to response DTO
   * Centralized mapping using fragment mappers for better code organization
   * API response remains flat for backward compatibility
   */
  private mapVendorToResponse(
    vendor: Vendor,
    vendorId: string,
  ): VendorProfileResponseDto {
    const details = vendor.details;
    const onboardingStatus = this.calculateOnboardingStatus(vendor);
    const hasVendorProfile = !!(vendor.fullName && details?.acceptedTC);

    // Use fragment mappers to organize code while keeping response flat
    const businessDetails = this.mapBusinessDetails(vendor);
    const documentUrls = this.mapDocumentUrls(vendor);
    const rejectionDetails = this.mapRejectionDetails(vendor);

    // Build response by combining fragments and direct mappings
    const response: VendorProfileResponseDto = {
      // Vendor basic info - direct mapping
      id: vendor.id,
      aavakUserId: vendorId,
      phone: vendor.mobile || null,
      email: vendor.email,
      fullName: vendor.fullName,
      phoneVerified: vendor.mobileIsVerified,
      emailVerified: vendor.emailIsVerified,
      createdAt: vendor.createdAt || new Date(),
      updatedAt: vendor.updatedAt || new Date(),

      // Business details - from fragment
      ...businessDetails,

      // Document URLs - from fragment
      ...documentUrls,

      // Brands - direct mapping (return empty array if no brands)
      brands: details?.brands || [],

      // Status fields
      verificationStatus: details?.verificationStatus || 'pending',
      isActive: details?.isActive ?? true,
      isCompleted: details?.isCompleted ?? false,
      onboardingStep: details?.onboardingStep ?? 0,

      // Complex nested objects - from fragment mappers
      businessDetails: this.mapBusinessDetailsResponse(vendor),
      authorisedPersonDetails: this.mapAuthorisedPersonDetails(vendor),
      bankDetails: this.mapBankDetails(vendor),

      // Rejection tracking - from fragment
      ...rejectionDetails,

      // Onboarding and status
      hasVendorProfile,
      onboarding: onboardingStatus,

      // Legacy/deprecated fields - kept for backward compatibility
      platforms: [],
      deviceId: null,
      fcmToken: null,
      hashToken: null,
      isNewProfile: false,
    };

    return response;
  }

  private calculateOnboardingStatus(vendor: Vendor | null): {
    isCompleted: boolean;
    currentStep: number;
    completedSteps: number;
    totalSteps: number;
    steps: OnboardingStep[];
    completionPercentage: number;
    nextStep: string | null;
    canProceedToVerification: boolean;
  } {
    // Check document requirements if vendor exists
    // Note: Document validation is handled in individual step checks

    // Step 1: Account Creation with T&C
    const step1Requirements: string[] = [];
    if (!vendor) step1Requirements.push('Create vendor profile');
    if (!vendor?.fullName) step1Requirements.push('Full name');
    if (!vendor?.details?.acceptedTC)
      step1Requirements.push('Accept Terms & Conditions');
    // Email is now optional - can be verified separately via /vendor/email/verify-otp

    // Step 2: Business Details with GST Logic
    const step2Requirements: string[] = [];
    if (!vendor?.details?.businessName) step2Requirements.push('Business name');
    if (!vendor?.details?.businessAddress)
      step2Requirements.push('Business address');
    if (!vendor?.details?.hasGST && !vendor?.details?.selfDeclared) {
      step2Requirements.push('GST number or self-declaration');
    }
    if (!vendor?.details?.panCardDocumentUrl)
      step2Requirements.push('Business PAN card document');
    if (!vendor?.details?.authorizedPersonPanCardUrl)
      step2Requirements.push('Authorized person PAN card document');
    if (!vendor?.details?.authorizedPersonAadharCardUrl)
      step2Requirements.push('Authorized person Aadhar card document');
    if (!vendor?.details?.businessCertificateUrl)
      step2Requirements.push('Business registration certificate');
    if (vendor?.details?.hasGST && !vendor?.details?.gstCertificate)
      step2Requirements.push('GST certificate document');

    // Step 3: Brand Details
    const step3Requirements: string[] = [];
    if (!vendor?.details?.brands || vendor.details.brands.length === 0) {
      step3Requirements.push('At least 1 brand detail');
    } else {
      vendor.details.brands.forEach((brand, index) => {
        if (!brand.brandName)
          step3Requirements.push(`Brand ${index + 1}: Brand name`);
        if (!brand.natureOfBusiness)
          step3Requirements.push(`Brand ${index + 1}: Nature of business`);
        if (
          !brand.selectedCategoryIds ||
          brand.selectedCategoryIds.length === 0
        )
          step3Requirements.push(`Brand ${index + 1}: Category selection`);
      });
    }

    // Step 4: Bank Details
    const step4Requirements: string[] = [];
    if (!vendor?.details?.accountNumber)
      step4Requirements.push('Account number');
    if (!vendor?.details?.ifscCode) step4Requirements.push('IFSC code');
    if (!vendor?.details?.accountHolderName)
      step4Requirements.push('Account holder name');
    if (!vendor?.details?.bankProofDocumentUrl)
      step4Requirements.push('Bank proof document');

    // Step 5: Verification
    const step5Requirements: string[] = [];
    if (vendor?.details?.verificationStatus === 'pending')
      step5Requirements.push('Submit for verification');
    if (vendor?.details?.verificationStatus === 'under_review')
      step5Requirements.push('Awaiting admin approval');
    if (vendor?.details?.verificationStatus === 'rejected')
      step5Requirements.push('Address rejection comments and resubmit');

    const steps: OnboardingStep[] = [
      {
        step: 1,
        name: 'Create Profile',
        description:
          'Set up your basic vendor profile with full name and accept T&C (email verification is optional)',
        completed: !!(vendor && vendor.fullName && vendor.details?.acceptedTC),
        required: true,
        missingRequirements: step1Requirements,
        completedAt: vendor?.createdAt,
      },
      {
        step: 2,
        name: 'Business Details',
        description:
          'Provide business information, GST details, address and upload documents',
        completed: !!(
          vendor?.details?.businessName &&
          vendor?.details?.businessAddress &&
          (vendor?.details?.hasGST || vendor?.details?.selfDeclared) &&
          vendor?.details?.panCardDocumentUrl &&
          vendor?.details?.authorizedPersonPanCardUrl &&
          vendor?.details?.authorizedPersonAadharCardUrl &&
          vendor?.details?.businessCertificateUrl &&
          (!vendor?.details?.hasGST || vendor?.details?.gstCertificate)
        ),
        required: true,
        missingRequirements: step2Requirements,
        completedAt: vendor?.details?.businessName
          ? vendor?.updatedAt
          : undefined,
      },
      {
        step: 3,
        name: 'Brand Details',
        description: 'Submit brand information, category, and business nature',
        completed: !!(
          vendor?.details?.brands &&
          vendor.details.brands.length > 0 &&
          vendor.details.brands.every(
            (brand) =>
              !!(
                brand.brandName &&
                brand.natureOfBusiness &&
                brand.selectedCategoryIds?.length > 0
              ),
          )
        ),
        required: true,
        missingRequirements: step3Requirements,
        completedAt:
          vendor?.details?.brands && vendor.details.brands.length > 0
            ? vendor?.updatedAt
            : undefined,
      },
      {
        step: 4,
        name: 'Bank Details',
        description: 'Provide bank account information and upload bank proof',
        completed: !!(
          vendor?.details?.accountNumber &&
          vendor?.details?.ifscCode &&
          vendor?.details?.accountHolderName &&
          vendor?.details?.bankProofDocumentUrl
        ),
        required: true,
        missingRequirements: step4Requirements,
        completedAt: vendor?.details?.accountNumber
          ? vendor?.updatedAt
          : undefined,
      },
      {
        step: 5,
        name: 'Admin Verification',
        description: 'Submit profile for admin review and get verified status',
        completed:
          vendor?.details?.verificationStatus === 'verified' ||
          vendor?.details?.verificationStatus === 'approved',
        required: true,
        missingRequirements: step5Requirements,
        completedAt:
          vendor?.details?.verificationStatus === 'verified' ||
          vendor?.details?.verificationStatus === 'approved'
            ? vendor?.updatedAt
            : undefined,
      },
    ];

    const completedSteps = steps.filter((step) => step.completed).length;
    const currentStep = Math.max(
      vendor?.details?.onboardingStep || 1,
      completedSteps + 1,
    );
    const totalSteps = steps.length;
    const isCompleted = completedSteps === totalSteps;
    const completionPercentage = Math.round(
      (completedSteps / totalSteps) * 100,
    );

    // Find the next incomplete step
    const nextIncompleteStep = steps.find((step) => !step.completed);
    const nextStep = nextIncompleteStep ? nextIncompleteStep.name : null;

    // Check if vendor can proceed to verification (steps 1-4 complete)
    const canProceedToVerification =
      steps.slice(0, 4).every((step) => step.completed) &&
      vendor?.details?.verificationStatus !== 'verified';

    return {
      isCompleted,
      currentStep,
      completedSteps,
      totalSteps,
      steps,
      completionPercentage,
      nextStep,
      canProceedToVerification,
    };
  }

  private isValidS3Url(url: string): boolean {
    if (!url || typeof url !== 'string') {
      return false;
    }

    try {
      const urlObj = new URL(url);

      return urlObj.protocol === 'https:' || urlObj.protocol === 'http:';
    } catch {
      return false;
    }
  }

  /**
   * Check if an email has a verified OTP record that hasn't expired
   * @param email - Email address to check
   * @returns true if verified and not expired, false otherwise
   */
  private async checkEmailVerificationStatus(email: string): Promise<boolean> {
    // Find the most recent verified OTP for this email
    const verifiedOtp = await this.emailOtpRepository.findOne({
      where: { email, verified: true },
      order: { createdAt: 'DESC' },
    });

    if (!verifiedOtp) {
      return false;
    }

    // Check if OTP is still within valid timeframe
    const isStillValid = new Date() <= verifiedOtp.expiresAt;

    return isStillValid;
  }

  /**
   * RPC Method: Find vendor names by IDs
   * Used by other services to get vendor business names
   */
  async findVendorNamesByIds(
    vendorIds: string[],
  ): Promise<Array<{ id: string; businessName: string }>> {
    if (!vendorIds || vendorIds.length === 0) {
      return [];
    }

    const vendors = await this.vendorRepository
      .createQueryBuilder('vendor')
      .leftJoinAndSelect('vendor.details', 'details')
      .where('vendor.id IN (:...vendorIds)', { vendorIds })
      .select(['vendor.id', 'details.businessName'])
      .getMany();

    return vendors.map((v) => ({
      id: v.id,
      businessName: v.details?.businessName || 'Unknown Vendor',
    }));
  }

  /**
   * Search brands with pagination (Admin only)
   */
  async searchBrands(
    query: PaginationQueryDto,
  ): Promise<PaginatedResponseDto<VendorBrand>> {
    const page = query.getCurrentPage();
    const pageSize = PaginationHelper.normalizePageSize(query.pageSize || 20);
    const skip = PaginationHelper.getSkip(page, pageSize);

    // Build query
    const queryBuilder = this.vendorBrandRepository
      .createQueryBuilder('brand')
      .where('brand.isActive = :isActive', { isActive: true });

    // Apply search filter
    if (query.search) {
      queryBuilder.andWhere('brand.brandName LIKE :search', {
        search: `%${query.search}%`,
      });
    }

    // Get total count
    const totalRows = await queryBuilder.getCount();

    // Get paginated data
    const brands = await queryBuilder
      .orderBy('brand.createdAt', 'DESC')
      .skip(skip)
      .take(pageSize)
      .getMany();

    return PaginationHelper.buildResponse(brands, page, pageSize, totalRows);
  }
}
