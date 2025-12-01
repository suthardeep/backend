import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vendor } from '../entities/vendor.entity';
import { RejectVendorDto } from '../dto/reject-vendor.dto';

@Injectable()
export class VendorAdminService {
  constructor(
    @InjectRepository(Vendor)
    private vendorRepository: Repository<Vendor>,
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
      const query = this.vendorRepository.createQueryBuilder('vendor');

      if (filters?.verificationStatus) {
        query.andWhere('vendor.verificationStatus = :status', {
          status: filters.verificationStatus,
        });
      }

      if (filters?.onboardingStep) {
        query.andWhere('vendor.onboardingStep = :step', {
          step: filters.onboardingStep,
        });
      }

      if (filters?.email) {
        query.andWhere('vendor.email LIKE :email', {
          email: `%${filters.email}%`,
        });
      }

      if (filters?.businessName) {
        query.andWhere('vendor.businessName LIKE :businessName', {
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
      relations: ['documents'],
    });

    if (!vendor) {
      throw new NotFoundException('Vendor not found');
    }

    return vendor;
  }

  async approveVendor(vendorId: string): Promise<Vendor> {
    const vendor = await this.getVendorById(vendorId);

    // Validate vendor can be approved
    if (vendor.verificationStatus === 'verified') {
      throw new BadRequestException('Vendor is already verified');
    }

    if (vendor.verificationStatus === 'rejected') {
      throw new BadRequestException(
        'Rejected vendor cannot be approved directly',
      );
    }

    if (vendor.verificationStatus !== 'under_review') {
      throw new BadRequestException(
        'Only vendors under review can be approved',
      );
    }

    // Validate onboarding completion
    if (vendor.onboardingStep < 5) {
      throw new BadRequestException(
        'Vendor onboarding not complete. Cannot approve.',
      );
    }

    // Update vendor status
    vendor.verificationStatus = 'verified';
    vendor.isCompleted = true;

    // Clear any previous rejection data
    vendor.rejectionStep = undefined;
    vendor.rejectionReason = undefined;
    vendor.lastRejectionAt = undefined;

    const approvedVendor = await this.vendorRepository.save(vendor);

    return approvedVendor;
  }

  async rejectVendor(
    rejectDto: RejectVendorDto,
    adminId: string,
  ): Promise<Vendor> {
    const vendor = await this.getVendorById(rejectDto.vendorId);

    // Validate vendor can be rejected
    if (vendor.verificationStatus === 'verified') {
      throw new BadRequestException('Verified vendor cannot be rejected');
    }

    if (vendor.verificationStatus !== 'under_review') {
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
    if (!vendor.rejectionHistory) {
      vendor.rejectionHistory = [];
    }

    // Add to rejection history
    vendor.rejectionHistory.push(rejectionReason);

    // Update vendor status
    vendor.verificationStatus = 'rejected';
    vendor.rejectionStep = rejectDto.rejectionStep;
    vendor.rejectionReason = rejectionReason;
    vendor.lastRejectionAt = new Date();

    // Revert onboarding step to the rejected step so vendor knows where to fix
    vendor.onboardingStep = rejectDto.rejectionStep;

    const rejectedVendor = await this.vendorRepository.save(vendor);

    return rejectedVendor;
  }

  async resubmitAfterRejection(
    keycloakUserId: string,
  ): Promise<{ message: string }> {
    const vendor = await this.vendorRepository.findOne({
      where: { keycloakUserId },
    });

    if (!vendor) {
      throw new NotFoundException('Vendor not found');
    }

    if (vendor.verificationStatus !== 'rejected') {
      throw new BadRequestException('Vendor is not in rejected state');
    }

    // Update status back to pending for resubmission
    vendor.verificationStatus = 'pending';
    vendor.submittedForVerificationAt = undefined;

    // Mark the rejection as resolved in history
    if (vendor.rejectionHistory && vendor.rejectionHistory.length > 0) {
      const lastRejection =
        vendor.rejectionHistory[vendor.rejectionHistory.length - 1];
      if (lastRejection) {
        lastRejection.resolvedAt = new Date();
      }
    }

    await this.vendorRepository.save(vendor);

    return {
      message:
        'Vendor status reset to pending. You can now resubmit your profile.',
    };
  }

  async getVendorsByStatus(verificationStatus: string): Promise<Vendor[]> {
    return this.vendorRepository.find({
      where: { verificationStatus },
      order: { submittedForVerificationAt: 'DESC' },
    });
  }
}
