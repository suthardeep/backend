import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vendor } from '../entities/vendor.entity';
import { VendorDetails } from '../entities/vendor-details.entity';
import { RejectVendorDto } from '../dto/reject-vendor.dto';
import { VendorListSimpleItemDto } from '../dto/vendor-list-simple.dto';
import { PaginationMetaDto } from '../../../../common/src/dto/api-response.dto';
import { ResponseUtil } from '../../../../common/src/utils/response.util';

@Injectable()
export class VendorAdminService {
  constructor(
    @InjectRepository(Vendor)
    private vendorRepository: Repository<Vendor>,

    @InjectRepository(VendorDetails)
    private vendorDetailsRepository: Repository<VendorDetails>,
  ) {}

  async getVendors(filters?: {
    verificationStatus?: string;
    onboardingStep?: number;
    email?: string;
    businessName?: string;
    skip?: number;
    take?: number;
  }) {
    try {
      const query = this.vendorRepository
        .createQueryBuilder('vendor')
        .leftJoinAndSelect('vendor.details', 'details');

      if (filters?.verificationStatus) {
        query.andWhere('details.verificationStatus = :status', {
          status: filters.verificationStatus,
        });
      }

      if (filters?.onboardingStep) {
        query.andWhere('details.onboardingStep = :step', {
          step: filters.onboardingStep,
        });
      }

      if (filters?.email) {
        query.andWhere('vendor.email LIKE :email', {
          email: `%${filters.email}%`,
        });
      }

      if (filters?.businessName) {
        query.andWhere('details.businessName LIKE :businessName', {
          businessName: `%${filters.businessName}%`,
        });
      }

      query.orderBy('vendor.createdAt', 'DESC');

      const skip = filters?.skip || 0;
      const take = filters?.take || 20;

      const [vendors, total] = await query
        .skip(skip)
        .take(take)
        .getManyAndCount();

      return {
        data: vendors,
        pagination: {
          total,
          skip,
          take,
        },
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException('Failed to fetch vendors: ' + message);
    }
  }

  async getVendorById(vendorId: string): Promise<Vendor> {
    const vendor = await this.vendorRepository.findOne({
      where: { id: vendorId },
      relations: ['documents', 'details'],
    });

    if (!vendor) {
      throw new NotFoundException('Vendor not found');
    }

    return vendor;
  }

  async approveVendor(vendorId: string): Promise<Vendor> {
    const vendor = await this.getVendorById(vendorId);

    if (!vendor.details) {
      throw new NotFoundException('Vendor details not found. Cannot reject.');
    }

    // Validate vendor can be approved
    if (vendor.details.verificationStatus === 'verified') {
      throw new BadRequestException('Vendor is already verified');
    }

    if (vendor.details.verificationStatus === 'rejected') {
      throw new BadRequestException(
        'Rejected vendor cannot be approved directly',
      );
    }

    if (vendor.details.verificationStatus !== 'under_review') {
      throw new BadRequestException(
        'Only vendors under review can be approved',
      );
    }

    // Validate onboarding completion
    if (vendor.details.onboardingStep < 5) {
      throw new BadRequestException(
        'Vendor onboarding not complete. Cannot approve.',
      );
    }

    // Update vendor status
    vendor.details.verificationStatus = 'verified';
    vendor.details.isCompleted = true;

    // Clear any previous rejection data
    vendor.details.rejectionStep = undefined;
    vendor.details.rejectionReason = undefined;
    vendor.details.lastRejectionAt = undefined;

    await this.vendorDetailsRepository.save(vendor.details);

    return vendor;
  }

  async rejectVendor(
    rejectDto: RejectVendorDto,
    adminId: string,
  ): Promise<Vendor> {
    const vendor = await this.getVendorById(rejectDto.vendorId);

    if (!vendor.details) {
      throw new NotFoundException('Vendor details not found. Cannot reject.');
    }

    // Validate vendor can be rejected
    if (vendor.details.verificationStatus === 'verified') {
      throw new BadRequestException('Verified vendor cannot be rejected');
    }

    if (vendor.details.verificationStatus !== 'under_review') {
      throw new BadRequestException(
        'Only vendors under review can be rejected',
      );
    }

    if (rejectDto.rejectionStep < 1 || rejectDto.rejectionStep > 5) {
      throw new BadRequestException('Invalid rejection step. Must be 1-5.');
    }

    // Create rejection reason object
    const rejectionReason = {
      step: rejectDto.rejectionStep,
      reason: rejectDto.reason,
      failedField: rejectDto.failedField || undefined,
      timestamp: new Date(),
      rejectedBy: adminId,
    };

    // Initialize rejection history if not present
    if (!vendor.details.rejectionHistory) {
      vendor.details.rejectionHistory = [];
    }

    // Add to rejection history
    vendor.details.rejectionHistory.push(rejectionReason);

    // Update vendor status
    vendor.details.verificationStatus = 'rejected';
    vendor.details.rejectionStep = rejectDto.rejectionStep;
    vendor.details.rejectionReason = rejectionReason;
    vendor.details.lastRejectionAt = new Date();

    // Revert onboarding step to the rejected step so vendor knows where to fix
    vendor.details.onboardingStep = rejectDto.rejectionStep;

    await this.vendorDetailsRepository.save(vendor.details);

    return vendor;
  }

  async resubmitAfterRejection(
    keycloakUserId: string,
  ): Promise<{ message: string }> {
    const vendor = await this.vendorRepository.findOne({
      where: { keycloakUserId },
      relations: ['details'],
    });

    if (!vendor) {
      throw new NotFoundException('Vendor not found');
    }

    if (!vendor.details) {
      throw new NotFoundException(
        'Vendor details not found. Please contact support.',
      );
    }

    if (vendor.details.verificationStatus !== 'rejected') {
      throw new BadRequestException('Vendor is not in rejected state');
    }

    // Update status back to pending for resubmission
    vendor.details.verificationStatus = 'pending';
    vendor.details.submittedForVerificationAt = undefined;

    // Mark the rejection as resolved in history
    if (
      vendor.details.rejectionHistory &&
      vendor.details.rejectionHistory.length > 0
    ) {
      const lastRejection =
        vendor.details.rejectionHistory[
          vendor.details.rejectionHistory.length - 1
        ];
      if (lastRejection) {
        lastRejection.resolvedAt = new Date();
      }
    }

    await this.vendorDetailsRepository.save(vendor.details);

    return {
      message:
        'Vendor status reset to pending. You can now resubmit your profile.',
    };
  }

  async getVendorsByStatus(verificationStatus: string): Promise<Vendor[]> {
    return this.vendorRepository
      .createQueryBuilder('vendor')
      .leftJoinAndSelect('vendor.details', 'details')
      .where('details.verificationStatus = :verificationStatus', {
        verificationStatus,
      })
      .orderBy('details.submittedForVerificationAt', 'DESC')
      .getMany();
  }

  async getVendorsListSimple(
    page: number = 1,
    pageSize: number = 10,
    search?: string,
  ): Promise<{ data: VendorListSimpleItemDto[]; meta: PaginationMetaDto }> {
    const skip = (page - 1) * pageSize;

    const query = this.vendorRepository.createQueryBuilder('vendor');

    if (search) {
      const searchPattern = `%${search}%`;
      query.where(
        '(vendor.fullName LIKE :search OR vendor.email LIKE :search)',
        { search: searchPattern },
      );
    }

    query.orderBy('vendor.fullName', 'ASC').skip(skip).take(pageSize);

    const [vendors, total] = await query.getManyAndCount();

    const data = vendors.map((v) => ({
      id: v.id,
      fullName: v.fullName || v.email || v.id,
      email: v.email || '',
    }));

    const meta = ResponseUtil.createPaginationMeta(page, pageSize, total);

    return { data, meta };
  }
}
