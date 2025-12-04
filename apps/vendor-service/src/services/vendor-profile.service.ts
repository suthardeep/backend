/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return */
import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { Vendor } from '../entities/vendor.entity';
import { VendorDetails } from '../entities/vendor-details.entity';
import { DocumentType } from '../entities/vendor-document.entity';
import { CreateVendorProfileDto } from '../dto/create-vendor-profile.dto';
import { CreateBusinessDetailsDto } from '../dto/create-business-details.dto';
import { CreateBrandDetailsDto } from '../dto/create-brand-details.dto';
import { CreateBankDetailsDto } from '../dto/create-bank-details.dto';
import { DocumentService } from './document.service';
import { SsoClientService } from '../../../../common/src/services/sso-client.service';
import { MediaService } from '../../../../apps/media/src/services/media.service';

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

    private documentService: DocumentService,
    private ssoClientService: SsoClientService,
    private httpService: HttpService,
    private mediaService: MediaService,
    private dataSource: DataSource,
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

      // Create vendor profile and details in transaction (Step 1 - Basic Profile)
      const vendor = await this.dataSource.transaction(async (manager) => {
        // Create Vendor (authentication only)
        const newVendor = manager.create(Vendor, {
          keycloakUserId,
          email: profileData.email,
          fullName: profileData.fullName,
          mobileIsVerified: false,
          emailIsVerified: false,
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

      const onboardingStatus = await this.calculateOnboardingStatus(vendor);

      return {
        id: vendor.id,
        aavakUserId: keycloakUserId,
        phone: ssoUserData.phone,
        email: vendor.email,
        fullName: vendor.fullName,
        businessName: vendor.details?.businessName,
        taxId: vendor.details?.taxId,
        gstNumber: vendor.details?.gstNumber,
        panNumber: vendor.details?.panNumber,
        businessAddress: vendor.details?.businessAddress,
        verificationStatus: vendor.details?.verificationStatus,
        platforms: ssoUserData.platforms?.map((p: any) => p.platform) || [],
        phoneVerified: true,
        emailVerified: false,
        isActive: vendor.details?.isActive,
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

  async createBrandDetails(
    keycloakUserId: string,
    brandData: CreateBrandDetailsDto,
    authHeader?: string,
  ) {
    try {
      // Find vendor profile with details
      const vendor = await this.vendorRepository.findOne({
        where: { keycloakUserId },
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

      // Validate optional brand document
      if (brandData.brandDocumentId) {
        await this.validateMediaDocuments(vendor.id, [
          brandData.brandDocumentId,
        ]);
      }

      // Update brand details (Step 3)
      vendor.details.brandName = brandData.brandName;
      vendor.details.natureOfBusiness = brandData.natureOfBusiness;
      vendor.details.brandOwnerType = brandData.brandOwnerType;
      vendor.details.selectedCategory = brandData.selectedCategory;
      vendor.details.website = brandData.website;
      vendor.details.socialMedia = brandData.socialMedia;
      vendor.details.brandDocumentId = brandData.brandDocumentId;
      vendor.details.onboardingStep = Math.max(
        vendor.details.onboardingStep,
        3,
      );

      await this.vendorDetailsRepository.save(vendor.details);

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

      const onboardingStatus = await this.calculateOnboardingStatus(vendor);

      return {
        id: vendor.id,
        aavakUserId: keycloakUserId,
        phone: ssoUserData?.phone || null,
        email: vendor.email,
        fullName: vendor.fullName,
        businessName: vendor.details.businessName,
        gstNumber: vendor.details.gstNumber,
        panNumber: vendor.details.panNumber,
        brandName: vendor.details.brandName,
        natureOfBusiness: vendor.details.natureOfBusiness,
        brandOwnerType: vendor.details.brandOwnerType,
        selectedCategory: vendor.details.selectedCategory,
        website: vendor.details.website,
        socialMedia: vendor.details.socialMedia,
        businessAddress: vendor.details.businessAddress,
        verificationStatus: vendor.details.verificationStatus,
        platforms: ssoUserData?.platforms?.map((p: any) => p.platform) || [],
        phoneVerified: !!ssoUserData,
        emailVerified: false,
        isActive: vendor.details.isActive,
        deviceId: ssoUserData?.devices?.[0]?.deviceId || null,
        fcmToken: ssoUserData?.devices?.[0]?.fcmToken || null,
        hashToken: ssoUserData?.devices?.[0]?.hashToken || null,
        onboarding: onboardingStatus,
        createdAt: vendor.createdAt,
        updatedAt: vendor.updatedAt,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        'Failed to update brand details: ' + message,
      );
    }
  }

  async createBankDetails(
    keycloakUserId: string,
    bankData: CreateBankDetailsDto,
    authHeader?: string,
  ) {
    try {
      // Find vendor profile with details
      const vendor = await this.vendorRepository.findOne({
        where: { keycloakUserId },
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

      // Validate required bank proof document
      await this.validateMediaDocuments(vendor.id, [
        bankData.bankProofDocumentId,
      ]);

      // Update bank details (Step 4)
      vendor.details.accountNumber = bankData.accountNumber;
      vendor.details.ifscCode = bankData.ifscCode;
      vendor.details.accountHolderName = bankData.accountHolderName;
      vendor.details.bankProofDocumentId = bankData.bankProofDocumentId;
      vendor.details.onboardingStep = Math.max(
        vendor.details.onboardingStep,
        4,
      );

      await this.vendorDetailsRepository.save(vendor.details);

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

      const onboardingStatus = await this.calculateOnboardingStatus(vendor);

      return {
        id: vendor.id,
        aavakUserId: keycloakUserId,
        phone: ssoUserData?.phone || null,
        email: vendor.email,
        fullName: vendor.fullName,
        businessName: vendor.details.businessName,
        gstNumber: vendor.details.gstNumber,
        panNumber: vendor.details.panNumber,
        brandName: vendor.details.brandName,
        natureOfBusiness: vendor.details.natureOfBusiness,
        brandOwnerType: vendor.details.brandOwnerType,
        selectedCategory: vendor.details.selectedCategory,
        website: vendor.details.website,
        socialMedia: vendor.details.socialMedia,
        accountNumber: vendor.details.accountNumber,
        ifscCode: vendor.details.ifscCode,
        accountHolderName: vendor.details.accountHolderName,
        businessAddress: vendor.details.businessAddress,
        verificationStatus: vendor.details.verificationStatus,
        platforms: ssoUserData?.platforms?.map((p: any) => p.platform) || [],
        phoneVerified: !!ssoUserData,
        emailVerified: false,
        isActive: vendor.details.isActive,
        deviceId: ssoUserData?.devices?.[0]?.deviceId || null,
        fcmToken: ssoUserData?.devices?.[0]?.fcmToken || null,
        hashToken: ssoUserData?.devices?.[0]?.hashToken || null,
        onboarding: onboardingStatus,
        createdAt: vendor.createdAt,
        updatedAt: vendor.updatedAt,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        'Failed to update bank details: ' + message,
      );
    }
  }

  async createBusinessDetails(
    keycloakUserId: string,
    businessData: CreateBusinessDetailsDto,
    authHeader?: string,
  ) {
    try {
      // Find vendor profile with details
      const vendor = await this.vendorRepository.findOne({
        where: { keycloakUserId },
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

      // Update business details (Step 2)
      vendor.details.businessName = businessData.businessName;
      vendor.details.businessAddress = businessData.businessAddress;
      vendor.details.selfDeclared = businessData.selfDeclared;

      // Validate required documents
      const documentIds = [
        businessData.panCardDocumentId,
        businessData.businessCertificateId,
      ];

      if (businessData.gstNumber && businessData.gstCertificateId) {
        documentIds.push(businessData.gstCertificateId);
      }

      await this.validateMediaDocuments(vendor.id, documentIds);

      // Handle GST conditional logic
      if (businessData.gstNumber) {
        vendor.details.gstNumber = businessData.gstNumber;
        vendor.details.hasGST = true;
        vendor.details.selfDeclared = false;
        vendor.details.gstCertificateId = businessData.gstCertificateId;
      } else if (businessData.selfDeclared) {
        vendor.details.hasGST = false;
        vendor.details.gstNumber = undefined;
        vendor.details.gstCertificateId = undefined;
      }

      // Save document IDs
      vendor.details.panCardDocumentId = businessData.panCardDocumentId;
      vendor.details.businessCertificateId = businessData.businessCertificateId;

      vendor.details.onboardingStep = Math.max(
        vendor.details.onboardingStep,
        2,
      );

      await this.vendorDetailsRepository.save(vendor.details);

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

      const onboardingStatus = await this.calculateOnboardingStatus(vendor);

      return {
        id: vendor.id,
        aavakUserId: keycloakUserId,
        phone: ssoUserData?.phone || null,
        email: vendor.email,
        fullName: vendor.fullName,
        businessName: vendor.details.businessName,
        taxId: vendor.details.taxId,
        gstNumber: vendor.details.gstNumber,
        panNumber: vendor.details.panNumber,
        businessAddress: vendor.details.businessAddress,
        verificationStatus: vendor.details.verificationStatus,
        platforms: ssoUserData?.platforms?.map((p: any) => p.platform) || [],
        phoneVerified: !!ssoUserData,
        emailVerified: false,
        isActive: vendor.details.isActive,
        deviceId: ssoUserData?.devices?.[0]?.deviceId || null,
        fcmToken: ssoUserData?.devices?.[0]?.fcmToken || null,
        hashToken: ssoUserData?.devices?.[0]?.hashToken || null,
        onboarding: onboardingStatus,
        createdAt: vendor.createdAt,
        updatedAt: vendor.updatedAt,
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
        relations: ['details'],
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
        businessName: vendorProfile?.details?.businessName || null,
        taxId: vendorProfile?.details?.taxId || null,
        gstNumber: vendorProfile?.details?.gstNumber || null,
        panNumber: vendorProfile?.details?.panNumber || null,
        businessAddress: vendorProfile?.details?.businessAddress || null,
        verificationStatus:
          vendorProfile?.details?.verificationStatus || 'pending',
        platforms: ssoUserData?.platforms?.map((p: any) => p.platform) || [],
        phoneVerified: !!ssoUserData,
        emailVerified: false,
        isActive: vendorProfile?.details?.isActive ?? true,
        deviceId: ssoUserData?.devices?.[0]?.deviceId || null,
        fcmToken: ssoUserData?.devices?.[0]?.fcmToken || null,
        hashToken: ssoUserData?.devices?.[0]?.hashToken || null,
        isNewProfile: !hasVendorProfile,
        hasVendorProfile,
        onboarding: onboardingStatus,
        // Include rejection tracking info
        rejectionStep: vendorProfile?.details?.rejectionStep || null,
        rejectionReason: vendorProfile?.details?.rejectionReason || null,
        rejectionHistory: vendorProfile?.details?.rejectionHistory || null,
        lastRejectionAt: vendorProfile?.details?.lastRejectionAt || null,
        isCompleted: vendorProfile?.details?.isCompleted || false,
        onboardingStep: vendorProfile?.details?.onboardingStep || 1,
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
        relations: ['details'],
      });

      if (!vendor) {
        throw new BadRequestException('Vendor profile not found');
      }

      if (!vendor.details) {
        throw new BadRequestException(
          'Vendor details not found. Please contact support.',
        );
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
      vendor.details.verificationStatus = 'under_review';
      vendor.details.submittedForVerificationAt = new Date();
      vendor.details.verificationNotes = notes;
      vendor.details.onboardingStep = Math.max(
        vendor.details.onboardingStep,
        5,
      );

      await this.vendorDetailsRepository.save(vendor.details);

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
        await this.calculateOnboardingStatus(vendor);

      return {
        id: vendor.id,
        aavakUserId: keycloakUserId,
        phone: ssoUserData?.phone || null,
        email: vendor.email,
        fullName: vendor.fullName,
        businessName: vendor.details.businessName,
        taxId: vendor.details.taxId,
        gstNumber: vendor.details.gstNumber,
        panNumber: vendor.details.panNumber,
        businessAddress: vendor.details.businessAddress,
        verificationStatus: vendor.details.verificationStatus,
        platforms: ssoUserData?.platforms?.map((p: any) => p.platform) || [],
        phoneVerified: !!ssoUserData,
        emailVerified: false,
        isActive: vendor.details.isActive,
        deviceId: ssoUserData?.devices?.[0]?.deviceId || null,
        fcmToken: ssoUserData?.devices?.[0]?.fcmToken || null,
        hashToken: ssoUserData?.devices?.[0]?.hashToken || null,
        onboarding: finalOnboardingStatus,
        submittedForVerificationAt: vendor.details.submittedForVerificationAt,
        verificationNotes: vendor.details.verificationNotes,
        createdAt: vendor.createdAt,
        updatedAt: vendor.updatedAt,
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
    // Note: Document validation is handled in individual step checks

    // Step 1: Account Creation with T&C
    const step1Requirements: string[] = [];
    if (!vendor) step1Requirements.push('Create vendor profile');
    if (!vendor?.email) step1Requirements.push('Email address');
    if (!vendor?.fullName) step1Requirements.push('Full name');
    if (!vendor?.details?.acceptedTC)
      step1Requirements.push('Accept Terms & Conditions');

    // Step 2: Business Details with GST Logic
    const step2Requirements: string[] = [];
    if (!vendor?.details?.businessName) step2Requirements.push('Business name');
    if (!vendor?.details?.businessAddress)
      step2Requirements.push('Business address');
    if (!vendor?.details?.hasGST && !vendor?.details?.selfDeclared) {
      step2Requirements.push('GST number or self-declaration');
    }
    if (!vendor?.details?.panCardDocumentId)
      step2Requirements.push('PAN card document');
    if (!vendor?.details?.businessCertificateId)
      step2Requirements.push('Business registration certificate');
    if (vendor?.details?.hasGST && !vendor?.details?.gstCertificateId)
      step2Requirements.push('GST certificate document');

    // Step 3: Brand Details
    const step3Requirements: string[] = [];
    if (!vendor?.details?.brandName) step3Requirements.push('Brand name');
    if (!vendor?.details?.natureOfBusiness)
      step3Requirements.push('Nature of business');
    if (!vendor?.details?.brandOwnerType)
      step3Requirements.push('Brand owner type');
    if (!vendor?.details?.selectedCategory)
      step3Requirements.push('Category selection');

    // Step 4: Bank Details
    const step4Requirements: string[] = [];
    if (!vendor?.details?.accountNumber)
      step4Requirements.push('Account number');
    if (!vendor?.details?.ifscCode) step4Requirements.push('IFSC code');
    if (!vendor?.details?.accountHolderName)
      step4Requirements.push('Account holder name');
    if (!vendor?.details?.bankProofDocumentId)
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
          'Set up your basic vendor profile with email, full name, and accept T&C',
        completed: !!(
          vendor &&
          vendor.email &&
          vendor.fullName &&
          vendor.details?.acceptedTC
        ),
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
          vendor?.details?.panCardDocumentId &&
          vendor?.details?.businessCertificateId &&
          (!vendor?.details?.hasGST || vendor?.details?.gstCertificateId)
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
          vendor?.details?.brandName &&
          vendor?.details?.natureOfBusiness &&
          vendor?.details?.brandOwnerType &&
          vendor?.details?.selectedCategory
        ),
        required: true,
        missingRequirements: step3Requirements,
        completedAt: vendor?.details?.brandName ? vendor?.updatedAt : undefined,
      },
      {
        step: 4,
        name: 'Bank Details',
        description: 'Provide bank account information and upload bank proof',
        completed: !!(
          vendor?.details?.accountNumber &&
          vendor?.details?.ifscCode &&
          vendor?.details?.accountHolderName &&
          vendor?.details?.bankProofDocumentId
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
        completed: vendor?.details?.verificationStatus === 'verified',
        required: true,
        missingRequirements: step5Requirements,
        completedAt:
          vendor?.details?.verificationStatus === 'verified'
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
      totalSteps,
      steps,
      completionPercentage,
      nextStep,
      canProceedToVerification,
    };
  }

  private async validateMediaDocuments(
    vendorId: string,
    documentIds: string[],
  ): Promise<void> {
    // Use MediaService directly instead of HTTP API call for monolithic app
    for (const docId of documentIds) {
      if (!docId) continue; // Skip empty/undefined IDs

      try {
        // Get media file using MediaService directly
        const media = await this.mediaService.getMediaById(docId);

        // Validate that the document belongs to the vendor
        if (media.associatedEntityId !== vendorId) {
          throw new BadRequestException(
            `Document ${docId} does not belong to vendor`,
          );
        }

        // Note: MediaService.getMediaById already filters by ACTIVE status
        // so we don't need to check status again here
      } catch (error) {
        if (error instanceof BadRequestException) {
          throw error;
        }
        // MediaService throws NotFoundException for non-existent files
        throw new BadRequestException(
          `Failed to validate document ${docId}: Media not found`,
        );
      }
    }
  }

  private async validateStepDocuments(
    vendorId: string,
    documentIds: string[],
  ): Promise<boolean> {
    try {
      await this.validateMediaDocuments(
        vendorId,
        documentIds.filter((id) => id),
      ); // Filter out empty IDs
      return true;
    } catch {
      return false;
    }
  }
}
