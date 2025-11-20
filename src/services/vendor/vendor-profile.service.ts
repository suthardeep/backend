import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AavakUser } from '../../database/core/entities/aavak-user.entity';
import { Vendor } from '../../database/vendor/entities/vendor.entity';
import { CreateVendorProfileDto } from './dto/create-vendor-profile.dto';
import { CreateBusinessDetailsDto } from './dto/create-business-details.dto';
import { CreateLegalInfoDto } from './dto/create-legal-info.dto';

export interface OnboardingStep {
  step: number;
  name: string;
  completed: boolean;
  required: boolean;
}

@Injectable()
export class VendorProfileService {
  constructor(
    @InjectRepository(AavakUser)
    private aavakUserRepository: Repository<AavakUser>,

    @InjectRepository(Vendor)
    private vendorRepository: Repository<Vendor>,
  ) {}

  async createVendorProfile(
    keycloakUserId: string,
    profileData: CreateVendorProfileDto,
  ) {
    try {
      // Check if user exists
      const user = await this.aavakUserRepository.findOne({
        where: { keycloakUserId },
      });

      if (!user) {
        throw new BadRequestException('User not found');
      }

      // Check if vendor profile already exists
      const existingVendor = await this.vendorRepository.findOne({
        where: { keycloakUserId },
      });

      if (existingVendor) {
        throw new BadRequestException('Vendor profile already exists');
      }

      // Create vendor profile (Step 1 - Basic Profile)
      const vendor = await this.vendorRepository.save({
        keycloakUserId,
        email: profileData.email,
        fullName: profileData.fullName,
        onboardingStep: 1,
        isCompleted: false,
        verificationStatus: 'pending',
        isActive: true,
      });

      const onboardingStatus = this.calculateOnboardingStatus(vendor);

      return {
        id: vendor.id,
        aavakUserId: user.keycloakUserId,
        phone: user.phone,
        email: vendor.email,
        fullName: vendor.fullName,
        businessName: vendor.businessName,
        taxId: vendor.taxId,
        gstNumber: vendor.gstNumber,
        panNumber: vendor.panNumber,
        businessAddress: vendor.businessAddress,
        verificationStatus: vendor.verificationStatus,
        platforms: user.platforms,
        phoneVerified: user.phoneVerified,
        emailVerified: user.emailVerified,
        isActive: vendor.isActive,
        deviceId: user.deviceId,
        fcmToken: user.fcmToken,
        hashToken: user.hashToken,
        onboarding: onboardingStatus,
        createdAt: vendor.createdAt,
        updatedAt: vendor.updatedAt,
      };
    } catch (error) {
      throw new BadRequestException(
        'Failed to create vendor profile: ' + error.message,
      );
    }
  }

  async createLegalInfo(keycloakUserId: string, legalData: CreateLegalInfoDto) {
    try {
      // Find vendor profile
      const vendor = await this.vendorRepository.findOne({
        where: { keycloakUserId },
      });

      if (!vendor) {
        throw new BadRequestException(
          'Vendor profile not found. Please create profile first.',
        );
      }

      // Update legal information (Step 3)
      vendor.gstNumber = legalData.gstNumber;
      vendor.panNumber = legalData.panNumber;
      vendor.onboardingStep = Math.max(vendor.onboardingStep, 3);

      const updatedVendor = await this.vendorRepository.save(vendor);

      const user = await this.aavakUserRepository.findOne({
        where: { keycloakUserId },
      });

      if (!user) {
        throw new BadRequestException('User not found');
      }

      const onboardingStatus = this.calculateOnboardingStatus(updatedVendor);

      return {
        id: updatedVendor.id,
        aavakUserId: user.keycloakUserId,
        phone: user.phone,
        email: updatedVendor.email,
        fullName: updatedVendor.fullName,
        businessName: updatedVendor.businessName,
        taxId: updatedVendor.taxId,
        gstNumber: updatedVendor.gstNumber,
        panNumber: updatedVendor.panNumber,
        businessAddress: updatedVendor.businessAddress,
        verificationStatus: updatedVendor.verificationStatus,
        platforms: user.platforms,
        phoneVerified: user.phoneVerified,
        emailVerified: user.emailVerified,
        isActive: updatedVendor.isActive,
        deviceId: user.deviceId,
        fcmToken: user.fcmToken,
        hashToken: user.hashToken,
        onboarding: onboardingStatus,
        createdAt: updatedVendor.createdAt,
        updatedAt: updatedVendor.updatedAt,
      };
    } catch (error) {
      throw new BadRequestException(
        'Failed to update legal information: ' + error.message,
      );
    }
  }

  async createBusinessDetails(
    keycloakUserId: string,
    businessData: CreateBusinessDetailsDto,
  ) {
    try {
      // Find vendor profile
      const vendor = await this.vendorRepository.findOne({
        where: { keycloakUserId },
      });

      if (!vendor) {
        throw new BadRequestException(
          'Vendor profile not found. Please create profile first.',
        );
      }

      // Update business details (Step 2)
      vendor.businessName = businessData.businessName;
      vendor.taxId = businessData.taxId;
      vendor.businessAddress = businessData.businessAddress;
      vendor.onboardingStep = Math.max(vendor.onboardingStep, 2);

      const updatedVendor = await this.vendorRepository.save(vendor);

      const user = await this.aavakUserRepository.findOne({
        where: { keycloakUserId },
      });

      if (!user) {
        throw new BadRequestException('User not found');
      }

      const onboardingStatus = this.calculateOnboardingStatus(updatedVendor);

      return {
        id: updatedVendor.id,
        aavakUserId: user.keycloakUserId,
        phone: user.phone,
        email: updatedVendor.email,
        fullName: updatedVendor.fullName,
        businessName: updatedVendor.businessName,
        taxId: updatedVendor.taxId,
        gstNumber: updatedVendor.gstNumber,
        panNumber: updatedVendor.panNumber,
        businessAddress: updatedVendor.businessAddress,
        verificationStatus: updatedVendor.verificationStatus,
        platforms: user.platforms,
        phoneVerified: user.phoneVerified,
        emailVerified: user.emailVerified,
        isActive: updatedVendor.isActive,
        deviceId: user.deviceId,
        fcmToken: user.fcmToken,
        hashToken: user.hashToken,
        onboarding: onboardingStatus,
        createdAt: updatedVendor.createdAt,
        updatedAt: updatedVendor.updatedAt,
      };
    } catch (error) {
      throw new BadRequestException(
        'Failed to update business details: ' + error.message,
      );
    }
  }

  async getVendorProfile(keycloakUserId: string) {
    try {
      const user = await this.aavakUserRepository.findOne({
        where: { keycloakUserId },
      });

      if (!user) {
        throw new BadRequestException('User not found');
      }

      // Check if vendor profile exists
      const vendorProfile = await this.vendorRepository.findOne({
        where: { keycloakUserId },
      });

      const hasVendorProfile = !!vendorProfile;
      const onboardingStatus = this.calculateOnboardingStatus(vendorProfile);

      return {
        id: vendorProfile?.id || null,
        aavakUserId: user.keycloakUserId,
        phone: user.phone,
        email: vendorProfile?.email || user.email,
        fullName: vendorProfile?.fullName || user.fullName,
        businessName: vendorProfile?.businessName,
        taxId: vendorProfile?.taxId,
        gstNumber: vendorProfile?.gstNumber,
        panNumber: vendorProfile?.panNumber,
        businessAddress: vendorProfile?.businessAddress,
        verificationStatus: vendorProfile?.verificationStatus || 'pending',
        platforms: user.platforms,
        phoneVerified: user.phoneVerified,
        emailVerified: user.emailVerified,
        isActive: vendorProfile?.isActive || false,
        deviceId: user.deviceId,
        fcmToken: user.fcmToken,
        hashToken: user.hashToken,
        isNewProfile: !hasVendorProfile,
        hasVendorProfile,
        onboarding: onboardingStatus,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      };
    } catch (error) {
      throw new BadRequestException(
        'Failed to get vendor profile: ' + error.message,
      );
    }
  }

  private calculateOnboardingStatus(vendor: Vendor | null): {
    isCompleted: boolean;
    currentStep: number;
    totalSteps: number;
    steps: OnboardingStep[];
    completionPercentage: number;
  } {
    const steps: OnboardingStep[] = [
      {
        step: 1,
        name: 'Account Creation',
        completed: !!vendor,
        required: true,
      },
      {
        step: 2,
        name: 'Business Details',
        completed: !!(vendor?.businessName && vendor?.fullName),
        required: true,
      },
      {
        step: 3,
        name: 'Legal Information',
        completed: !!(vendor?.gstNumber && vendor?.panNumber),
        required: true,
      },
      {
        step: 4,
        name: 'Document Upload',
        completed: false, // Will be implemented later
        required: true,
      },
      {
        step: 5,
        name: 'Verification',
        completed: vendor?.verificationStatus === 'verified',
        required: true,
      },
    ];

    const completedSteps = steps.filter((step) => step.completed).length;
    const currentStep = vendor?.onboardingStep || 1;
    const totalSteps = steps.length;
    const isCompleted = completedSteps === totalSteps;
    const completionPercentage = Math.round(
      (completedSteps / totalSteps) * 100,
    );

    return {
      isCompleted,
      currentStep,
      totalSteps,
      steps,
      completionPercentage,
    };
  }
}
