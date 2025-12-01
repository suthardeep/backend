/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return */
import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vendor } from '../entities/vendor.entity';
import { DocumentType } from '../entities/vendor-document.entity';
import { CreateVendorProfileDto } from '../dto/create-vendor-profile.dto';
import { CreateBusinessDetailsDto } from '../dto/create-business-details.dto';
import { CreateLegalInfoDto } from '../dto/create-legal-info.dto';
import { DocumentService } from './document.service';
import { SsoClientService } from '../../../../common/src/services/sso-client.service';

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

    private documentService: DocumentService,
    private ssoClientService: SsoClientService,
  ) {}

  async createVendorProfile(
    keycloakUserId: string,
    profileData: CreateVendorProfileDto,
    authHeader?: string,
  ) {
    try {
      // Check if user exists in SSO
      let ssoUserData;
      try {
        if (authHeader) {
          ssoUserData = await this.ssoClientService.getUserProfile(
            keycloakUserId,
            authHeader.replace('Bearer ', ''),
          );
        }
      } catch {
        throw new BadRequestException('User not found in SSO system');
      }

      if (!ssoUserData) {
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

      const onboardingStatus = await this.calculateOnboardingStatus(vendor);

      return {
        id: vendor.id,
        aavakUserId: keycloakUserId,
        phone: ssoUserData.phone,
        email: vendor.email,
        fullName: vendor.fullName,
        businessName: vendor.businessName,
        taxId: vendor.taxId,
        gstNumber: vendor.gstNumber,
        panNumber: vendor.panNumber,
        businessAddress: vendor.businessAddress,
        verificationStatus: vendor.verificationStatus,
        platforms: ssoUserData.platforms?.map((p: any) => p.platform) || [],
        phoneVerified: true,
        emailVerified: false,
        isActive: vendor.isActive,
        deviceId: ssoUserData.devices?.[0]?.deviceId || null,
        fcmToken: ssoUserData.devices?.[0]?.fcmToken || null,
        hashToken: ssoUserData.devices?.[0]?.hashToken || null,
        onboarding: onboardingStatus,
        createdAt: vendor.createdAt,
        updatedAt: vendor.updatedAt,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        'Failed to create vendor profile: ' + message,
      );
    }
  }

  async createLegalInfo(
    keycloakUserId: string,
    legalData: CreateLegalInfoDto,
    authHeader?: string,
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

      // Update legal information (Step 3)
      vendor.gstNumber = legalData.gstNumber;
      vendor.panNumber = legalData.panNumber;
      vendor.onboardingStep = Math.max(vendor.onboardingStep, 3);

      const updatedVendor = await this.vendorRepository.save(vendor);

      // Get SSO user data
      let ssoUserData;
      try {
        if (authHeader) {
          ssoUserData = await this.ssoClientService.getUserProfile(
            keycloakUserId,
            authHeader.replace('Bearer ', ''),
          );
        }
      } catch (error) {
        console.log('Could not fetch SSO profile:', error);
      }

      const onboardingStatus =
        await this.calculateOnboardingStatus(updatedVendor);

      return {
        id: updatedVendor.id,
        aavakUserId: keycloakUserId,
        phone: ssoUserData?.phone || null,
        email: updatedVendor.email,
        fullName: updatedVendor.fullName,
        businessName: updatedVendor.businessName,
        taxId: updatedVendor.taxId,
        gstNumber: updatedVendor.gstNumber,
        panNumber: updatedVendor.panNumber,
        businessAddress: updatedVendor.businessAddress,
        verificationStatus: updatedVendor.verificationStatus,
        platforms: ssoUserData?.platforms?.map((p: any) => p.platform) || [],
        phoneVerified: !!ssoUserData,
        emailVerified: false,
        isActive: updatedVendor.isActive,
        deviceId: ssoUserData?.devices?.[0]?.deviceId || null,
        fcmToken: ssoUserData?.devices?.[0]?.fcmToken || null,
        hashToken: ssoUserData?.devices?.[0]?.hashToken || null,
        onboarding: onboardingStatus,
        createdAt: updatedVendor.createdAt,
        updatedAt: updatedVendor.updatedAt,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        'Failed to update legal information: ' + message,
      );
    }
  }

  async createBusinessDetails(
    keycloakUserId: string,
    businessData: CreateBusinessDetailsDto,
    authHeader?: string,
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

      // Get SSO user data
      let ssoUserData;
      try {
        if (authHeader) {
          ssoUserData = await this.ssoClientService.getUserProfile(
            keycloakUserId,
            authHeader.replace('Bearer ', ''),
          );
        }
      } catch (error) {
        console.log('Could not fetch SSO profile:', error);
      }

      const onboardingStatus =
        await this.calculateOnboardingStatus(updatedVendor);

      return {
        id: updatedVendor.id,
        aavakUserId: keycloakUserId,
        phone: ssoUserData?.phone || null,
        email: updatedVendor.email,
        fullName: updatedVendor.fullName,
        businessName: updatedVendor.businessName,
        taxId: updatedVendor.taxId,
        gstNumber: updatedVendor.gstNumber,
        panNumber: updatedVendor.panNumber,
        businessAddress: updatedVendor.businessAddress,
        verificationStatus: updatedVendor.verificationStatus,
        platforms: ssoUserData?.platforms?.map((p: any) => p.platform) || [],
        phoneVerified: !!ssoUserData,
        emailVerified: false,
        isActive: updatedVendor.isActive,
        deviceId: ssoUserData?.devices?.[0]?.deviceId || null,
        fcmToken: ssoUserData?.devices?.[0]?.fcmToken || null,
        hashToken: ssoUserData?.devices?.[0]?.hashToken || null,
        onboarding: onboardingStatus,
        createdAt: updatedVendor.createdAt,
        updatedAt: updatedVendor.updatedAt,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        'Failed to update business details: ' + message,
      );
    }
  }

  async getVendorProfile(keycloakUserId: string, authHeader?: string) {
    try {
      // Get user data from SSO
      let ssoUserData;
      try {
        if (authHeader) {
          ssoUserData = await this.ssoClientService.getUserProfile(
            keycloakUserId,
            authHeader.replace('Bearer ', ''),
          );
        }
      } catch (error) {
        console.log('Could not fetch SSO profile:', error);
      }

      // Check if vendor profile exists
      const vendorProfile = await this.vendorRepository.findOne({
        where: { keycloakUserId },
      });

      const hasVendorProfile = !!vendorProfile;
      const onboardingStatus =
        await this.calculateOnboardingStatus(vendorProfile);

      // Combine SSO data + vendor profile data
      return {
        id: vendorProfile?.id || null,
        aavakUserId: keycloakUserId,
        phone: ssoUserData?.phone || null,
        email: vendorProfile?.email || null,
        fullName: vendorProfile?.fullName || null,
        businessName: vendorProfile?.businessName || null,
        taxId: vendorProfile?.taxId || null,
        gstNumber: vendorProfile?.gstNumber || null,
        panNumber: vendorProfile?.panNumber || null,
        businessAddress: vendorProfile?.businessAddress || null,
        verificationStatus: vendorProfile?.verificationStatus || 'pending',
        platforms: ssoUserData?.platforms?.map((p: any) => p.platform) || [],
        phoneVerified: !!ssoUserData,
        emailVerified: false,
        isActive: vendorProfile?.isActive ?? true,
        deviceId: ssoUserData?.devices?.[0]?.deviceId || null,
        fcmToken: ssoUserData?.devices?.[0]?.fcmToken || null,
        hashToken: ssoUserData?.devices?.[0]?.hashToken || null,
        isNewProfile: !hasVendorProfile,
        hasVendorProfile,
        onboarding: onboardingStatus,
        // Include rejection tracking info
        rejectionStep: vendorProfile?.rejectionStep || null,
        rejectionReason: vendorProfile?.rejectionReason || null,
        rejectionHistory: vendorProfile?.rejectionHistory || null,
        lastRejectionAt: vendorProfile?.lastRejectionAt || null,
        isCompleted: vendorProfile?.isCompleted || false,
        onboardingStep: vendorProfile?.onboardingStep || 1,
        createdAt: vendorProfile?.createdAt || new Date(),
        updatedAt: vendorProfile?.updatedAt || new Date(),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException('Failed to get vendor profile: ' + message);
    }
  }

  async submitForVerification(
    keycloakUserId: string,
    notes?: string,
    authHeader?: string,
  ) {
    try {
      const vendor = await this.vendorRepository.findOne({
        where: { keycloakUserId },
      });

      if (!vendor) {
        throw new BadRequestException('Vendor profile not found');
      }

      // Check if all required steps are complete
      const onboardingStatus = await this.calculateOnboardingStatus(vendor);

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
      vendor.verificationStatus = 'under_review';
      vendor.submittedForVerificationAt = new Date();
      vendor.verificationNotes = notes;
      vendor.onboardingStep = Math.max(vendor.onboardingStep, 5);

      const updatedVendor = await this.vendorRepository.save(vendor);

      // Get SSO user data
      let ssoUserData;
      try {
        if (authHeader) {
          ssoUserData = await this.ssoClientService.getUserProfile(
            keycloakUserId,
            authHeader.replace('Bearer ', ''),
          );
        }
      } catch (error) {
        console.log('Could not fetch SSO profile:', error);
      }

      const finalOnboardingStatus =
        await this.calculateOnboardingStatus(updatedVendor);

      return {
        id: updatedVendor.id,
        aavakUserId: keycloakUserId,
        phone: ssoUserData?.phone || null,
        email: updatedVendor.email,
        fullName: updatedVendor.fullName,
        businessName: updatedVendor.businessName,
        taxId: updatedVendor.taxId,
        gstNumber: updatedVendor.gstNumber,
        panNumber: updatedVendor.panNumber,
        businessAddress: updatedVendor.businessAddress,
        verificationStatus: updatedVendor.verificationStatus,
        platforms: ssoUserData?.platforms?.map((p: any) => p.platform) || [],
        phoneVerified: !!ssoUserData,
        emailVerified: false,
        isActive: updatedVendor.isActive,
        deviceId: ssoUserData?.devices?.[0]?.deviceId || null,
        fcmToken: ssoUserData?.devices?.[0]?.fcmToken || null,
        hashToken: ssoUserData?.devices?.[0]?.hashToken || null,
        onboarding: finalOnboardingStatus,
        submittedForVerificationAt: updatedVendor.submittedForVerificationAt,
        verificationNotes: updatedVendor.verificationNotes,
        createdAt: updatedVendor.createdAt,
        updatedAt: updatedVendor.updatedAt,
        message: 'Profile submitted for admin verification successfully',
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        'Failed to submit for verification: ' + message,
      );
    }
  }

  private async calculateOnboardingStatus(vendor: Vendor | null): Promise<{
    isCompleted: boolean;
    currentStep: number;
    totalSteps: number;
    steps: OnboardingStep[];
    completionPercentage: number;
    nextStep: string | null;
    canProceedToVerification: boolean;
  }> {
    // Check document requirements if vendor exists
    let documentsComplete = false;
    let documentDetails: {
      isComplete: boolean;
      missingDocuments: DocumentType[];
      uploadedDocuments: any[];
    } | null = null;
    if (vendor?.id) {
      try {
        documentDetails =
          await this.documentService.validateDocumentRequirements(vendor.id);
        documentsComplete = documentDetails.isComplete;
      } catch {
        documentsComplete = false;
        documentDetails = null;
      }
    }

    // Step 1: Account Creation
    const step1Requirements: string[] = [];
    if (!vendor) step1Requirements.push('Create vendor profile');
    if (!vendor?.email) step1Requirements.push('Email address');
    if (!vendor?.fullName) step1Requirements.push('Full name');

    // Step 2: Business Details
    const step2Requirements: string[] = [];
    if (!vendor?.businessName) step2Requirements.push('Business name');
    if (!vendor?.taxId) step2Requirements.push('Tax ID');
    if (!vendor?.businessAddress) step2Requirements.push('Business address');

    // Step 3: Legal Information
    const step3Requirements: string[] = [];
    if (!vendor?.gstNumber) step3Requirements.push('GST number');
    if (!vendor?.panNumber) step3Requirements.push('PAN number');

    // Step 4: Document Upload
    const step4Requirements: string[] = [];
    if (
      documentDetails &&
      documentDetails.missingDocuments &&
      documentDetails.missingDocuments.length > 0
    ) {
      // Convert DocumentType enum values to readable strings
      const documentTypeNames = {
        [DocumentType.GST_CERTIFICATE]: 'GST Certificate',
        [DocumentType.PAN_CARD]: 'PAN Card',
        [DocumentType.BUSINESS_LICENSE]: 'Business License',
        [DocumentType.ADDRESS_PROOF]: 'Address Proof',
        [DocumentType.BANK_STATEMENT]: 'Bank Statement',
        [DocumentType.OTHER]: 'Other Document',
      };
      step4Requirements.push(
        ...documentDetails.missingDocuments.map(
          (doc) => documentTypeNames[doc] || doc,
        ),
      );
    } else if (!vendor?.id) {
      step4Requirements.push('GST Certificate', 'PAN Card', 'Business License');
    }

    // Step 5: Verification
    const step5Requirements: string[] = [];
    if (vendor?.verificationStatus === 'pending')
      step5Requirements.push('Submit for verification');
    if (vendor?.verificationStatus === 'under_review')
      step5Requirements.push('Awaiting admin approval');
    if (vendor?.verificationStatus === 'rejected')
      step5Requirements.push('Address rejection comments and resubmit');

    const steps: OnboardingStep[] = [
      {
        step: 1,
        name: 'Create Profile',
        description:
          'Set up your basic vendor profile with email and full name',
        completed: !!vendor && !!vendor.email && !!vendor.fullName,
        required: true,
        missingRequirements: step1Requirements,
        completedAt: vendor?.createdAt,
      },
      {
        step: 2,
        name: 'Business Details',
        description:
          'Provide business information including company name, tax ID, and address',
        completed: !!(
          vendor?.businessName &&
          vendor?.taxId &&
          vendor?.businessAddress
        ),
        required: true,
        missingRequirements: step2Requirements,
        completedAt: vendor?.businessName ? vendor?.updatedAt : undefined,
      },
      {
        step: 3,
        name: 'Legal Information',
        description:
          'Submit legal compliance information including GST and PAN details',
        completed: !!(vendor?.gstNumber && vendor?.panNumber),
        required: true,
        missingRequirements: step3Requirements,
        completedAt: vendor?.gstNumber ? vendor?.updatedAt : undefined,
      },
      {
        step: 4,
        name: 'Document Upload',
        description: 'Upload required business documents for verification',
        completed: documentsComplete,
        required: true,
        missingRequirements: step4Requirements,
        completedAt: documentsComplete ? new Date() : undefined,
      },
      {
        step: 5,
        name: 'Admin Verification',
        description: 'Submit profile for admin review and get verified status',
        completed: vendor?.verificationStatus === 'verified',
        required: true,
        missingRequirements: step5Requirements,
        completedAt:
          vendor?.verificationStatus === 'verified'
            ? vendor?.updatedAt
            : undefined,
      },
    ];

    const completedSteps = steps.filter((step) => step.completed).length;
    const currentStep = Math.max(
      vendor?.onboardingStep || 1,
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
      vendor?.verificationStatus !== 'verified';

    return {
      isCompleted,
      currentStep,
      totalSteps,
      steps,
      completionPercentage,
      nextStep,
      canProceedToVerification,
    };
  }
}
