/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return */
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  HttpException,
  InternalServerErrorException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { Vendor } from '../entities/vendor.entity';
import { VendorDetails } from '../entities/vendor-details.entity';
import { CreateVendorProfileDto } from '../dto/create-vendor-profile.dto';
import { CreateBusinessDetailsDto } from '../dto/create-business-details.dto';
import { CreateBrandDetailsDto } from '../dto/create-brand-details.dto';
import { CreateBankDetailsDto } from '../dto/create-bank-details.dto';
import { DocumentService } from './document.service';
import { SsoClientService } from '../../../../common/src/services/sso-client.service';
import { EmailOtpVerification } from '../entities/email-otp-verification.entity';
import { VendorProfileResponseDto } from '../dto/vendor-profile-response.dto';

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

    private documentService: DocumentService,
    private ssoClientService: SsoClientService,
    private httpService: HttpService,
    private dataSource: DataSource,
  ) { }

  async createVendorProfile(
    keycloakUserId: string,
    profileData: CreateVendorProfileDto,
    authHeader?: string,
  ): Promise<VendorProfileResponseDto> {
    try {
      let ssoUserData;
      try {
        if (authHeader) {
          ssoUserData = await this.ssoClientService.getUserProfile(
            keycloakUserId,
            authHeader.replace('Bearer ', ''),
          );
        }
      } catch (error) {
        if (error instanceof HttpException) {
          throw error;
        }
        throw new NotFoundException('User not found in SSO system');
      }

      if (!ssoUserData) {
        throw new NotFoundException('User not found');
      }

      const existingVendor = await this.vendorRepository.findOne({
        where: { keycloakUserId },
      });

      if (existingVendor) {
        throw new ConflictException('Vendor profile already exists');
      }

      // Check if email has been verified via OTP
      const isEmailPreVerified = profileData.email
        ? await this.checkEmailVerificationStatus(profileData.email)
        : false;

      const vendor = await this.dataSource.transaction(async (manager) => {
        const newVendor = manager.create(Vendor, {
          keycloakUserId,
          email: profileData.email,
          fullName: profileData.fullName,
          mobile: ssoUserData?.phone || null,
          mobileIsVerified: !!ssoUserData?.phone,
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

      const onboardingStatus = this.calculateOnboardingStatus(vendorFromDb);

      const data: VendorProfileResponseDto = {
        id: vendorFromDb.id,
        aavakUserId: keycloakUserId,
        phone: vendorFromDb.mobile || ssoUserData.phone || null,
        email: vendorFromDb.email,
        fullName: vendorFromDb.fullName,
        businessName: vendorFromDb.details?.businessName || undefined,
        businessAddress: vendorFromDb.details?.businessAddress
          ? {
            name: vendorFromDb.details.businessName || null,
            addressLine1: vendorFromDb.details.businessAddress.street || null,
            addressLine2:
              vendorFromDb.details.businessAddress.addressLine2 || null,
            pinCode: vendorFromDb.details.businessAddress.pincode || null,
            city: vendorFromDb.details.businessAddress.city || null,
            state: vendorFromDb.details.businessAddress.state || null,
            panCard: vendorFromDb.details.panCardDocumentUrl || null,
            panCardId: vendorFromDb.details.panCardDocumentId || null,
            registrationCertificate:
              vendorFromDb.details.businessCertificateUrl || null,
            registrationCertificateId:
              vendorFromDb.details.businessCertificateId || null,
          }
          : null,
        authorisedPersonDetails: vendorFromDb.details?.authorisedPersonDetails
          ? {
            name: vendorFromDb.details.authorisedPersonDetails.name || null,
            mobileNumber:
              vendorFromDb.details.authorisedPersonDetails.mobileNumber ||
              null,
            email: vendorFromDb.details.authorisedPersonDetails.email || null,
            panCard: vendorFromDb.details.authorizedPersonPanCardUrl || null,
            panCardId: vendorFromDb.details.authorizedPersonPanCardId || null,
            aadharCard:
              vendorFromDb.details.authorizedPersonAadharCardUrl || null,
            aadharCardId:
              vendorFromDb.details.authorizedPersonAadharCardId || null,
          }
          : null,
        gstNumber: vendorFromDb.details?.gstNumber || undefined,
        selfDeclared: vendorFromDb.details?.selfDeclared ?? false,
        gstCertificate: vendorFromDb.details?.gstCertificate || undefined,
        gstCertificateId: vendorFromDb.details?.gstCertificateId || undefined,
        brands: vendorFromDb.details?.brands || undefined,
        bankDetails: vendorFromDb.details?.accountNumber
          ? {
            accountNumber: vendorFromDb.details.accountNumber,
            ifscCode: vendorFromDb.details.ifscCode,
            accountHolderName: vendorFromDb.details.accountHolderName,
            bankProof: vendorFromDb.details.bankProofDocumentUrl || null,
            bankProofId: vendorFromDb.details.bankProofDocumentId || null,
          }
          : null,
        verificationStatus:
          vendorFromDb.details?.verificationStatus || 'pending',
        platforms: ssoUserData.platforms?.map((p: any) => p.platform) || [],
        phoneVerified: vendorFromDb.mobileIsVerified,
        emailVerified: vendorFromDb.emailIsVerified,
        isActive: vendorFromDb.details?.isActive ?? true,
        deviceId: ssoUserData.devices?.[0]?.deviceId || null,
        fcmToken: ssoUserData.devices?.[0]?.fcmToken || null,
        hashToken: ssoUserData.devices?.[0]?.hashToken || null,
        isNewProfile: false,
        hasVendorProfile: true,
        isCompleted: vendorFromDb.details?.isCompleted ?? false,
        onboardingStep: vendorFromDb.details?.onboardingStep ?? 0,
        onboarding: onboardingStatus,
        createdAt: vendorFromDb.createdAt,
        updatedAt: vendorFromDb.updatedAt,
      };

      return data;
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
    keycloakUserId: string,
    brandData: CreateBrandDetailsDto,
    authHeader?: string,
  ): Promise<VendorProfileResponseDto> {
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

      // Collect all brand document URLs from all brands and validate
      brandData.brands.forEach((brand) => {
        if (brand.brandDocuments && brand.brandDocuments.length > 0) {
          const hasValidUrls = brand.brandDocuments.every((url: string) =>
            this.isValidS3Url(url),
          );
          if (!hasValidUrls) {
            throw new BadRequestException(
              `Brand "${brand.brandName}" has invalid document URLs`,
            );
          }
        }
      });

      // Update brand details (Step 3) - save as array with S3 URLs
      vendor.details.brands = brandData.brands;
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

      // Sync mobile information from SSO to vendor record if available
      try {
        if (ssoUserData?.phone && vendor.mobile !== ssoUserData.phone) {
          vendor.mobile = ssoUserData.phone;
          vendor.mobileIsVerified = true;
          await this.vendorRepository.save(vendor);
        }
      } catch (err) {
        console.log('Failed to sync vendor mobile from SSO:', err);
      }

      const onboardingStatus = this.calculateOnboardingStatus(vendor);

      const data: VendorProfileResponseDto = {
        id: vendor.id,
        aavakUserId: keycloakUserId,
        phone: vendor.mobile || ssoUserData?.phone || null,
        email: vendor.email,
        fullName: vendor.fullName,
        businessName: vendor.details.businessName,
        businessAddress: vendor.details.businessAddress
          ? {
            name: vendor.details.businessName || null,
            addressLine1: vendor.details.businessAddress.street || null,
            addressLine2: vendor.details.businessAddress.addressLine2 || null,
            pinCode: vendor.details.businessAddress.pincode || null,
            city: vendor.details.businessAddress.city || null,
            state: vendor.details.businessAddress.state || null,
            panCard: vendor.details.panCardDocumentUrl || null,
            panCardId: vendor.details.panCardDocumentId || null,
            registrationCertificate:
              vendor.details.businessCertificateUrl || null,
            registrationCertificateId:
              vendor.details.businessCertificateId || null,
          }
          : null,
        authorisedPersonDetails: vendor.details.authorisedPersonDetails
          ? {
            name: vendor.details.authorisedPersonDetails.name || null,
            mobileNumber:
              vendor.details.authorisedPersonDetails.mobileNumber || null,
            email: vendor.details.authorisedPersonDetails.email || null,
            panCard: vendor.details.authorizedPersonPanCardUrl || null,
            panCardId: vendor.details.authorizedPersonPanCardId || null,
            aadharCard: vendor.details.authorizedPersonAadharCardUrl || null,
            aadharCardId: vendor.details.authorizedPersonAadharCardId || null,
          }
          : null,
        gstNumber: vendor.details.gstNumber,
        selfDeclared: vendor.details.selfDeclared ?? false,
        gstCertificate: vendor.details.gstCertificate || undefined,
        gstCertificateId: vendor.details.gstCertificateId || undefined,
        brands: vendor.details.brands,
        bankDetails: vendor.details.accountNumber
          ? {
            accountNumber: vendor.details.accountNumber,
            ifscCode: vendor.details.ifscCode,
            accountHolderName: vendor.details.accountHolderName,
          }
          : null,
        verificationStatus: vendor.details.verificationStatus,
        platforms: ssoUserData?.platforms?.map((p: any) => p.platform) || [],
        phoneVerified: vendor.mobileIsVerified || !!ssoUserData,
        emailVerified: vendor.emailIsVerified,
        isActive: vendor.details.isActive,
        deviceId: ssoUserData?.devices?.[0]?.deviceId || null,
        fcmToken: ssoUserData?.devices?.[0]?.fcmToken || null,
        hashToken: ssoUserData?.devices?.[0]?.hashToken || null,
        isNewProfile: false,
        hasVendorProfile: true,
        isCompleted: vendor.details.isCompleted ?? false,
        onboardingStep: vendor.details.onboardingStep,
        onboarding: onboardingStatus,
        createdAt: vendor.createdAt,
        updatedAt: vendor.updatedAt,
      };

      return data;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new InternalServerErrorException(
        'Failed to update brand details: ' + message,
      );
    }
  }

  async createBankDetails(
    keycloakUserId: string,
    bankData: CreateBankDetailsDto,
    authHeader?: string,
  ): Promise<VendorProfileResponseDto> {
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

      // Validate required bank proof document S3 URL
      if (!this.isValidS3Url(bankData.bankProofDocument)) {
        throw new BadRequestException(
          'Bank proof document must have a valid S3 URL',
        );
      }

      // Update bank details (Step 4)
      vendor.details.accountNumber = bankData.accountNumber;
      vendor.details.ifscCode = bankData.ifscCode;
      vendor.details.accountHolderName = bankData.accountHolderName;
      vendor.details.bankProofDocumentUrl = bankData.bankProofDocument;
      vendor.details.bankProofDocumentId =
        bankData.bankProofDocumentId ?? undefined;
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

      // Sync mobile information from SSO to vendor record if available
      try {
        if (ssoUserData?.phone && vendor.mobile !== ssoUserData.phone) {
          vendor.mobile = ssoUserData.phone;
          vendor.mobileIsVerified = true;
          await this.vendorRepository.save(vendor);
        }
      } catch (err) {
        console.log('Failed to sync vendor mobile from SSO:', err);
      }

      const onboardingStatus = this.calculateOnboardingStatus(vendor);

      const data: VendorProfileResponseDto = {
        id: vendor.id,
        aavakUserId: keycloakUserId,
        phone: vendor.mobile || ssoUserData?.phone || null,
        email: vendor.email,
        fullName: vendor.fullName,
        businessName: vendor.details.businessName,
        businessAddress: vendor.details.businessAddress
          ? {
            name: vendor.details.businessName || null,
            addressLine1: vendor.details.businessAddress.street || null,
            addressLine2: vendor.details.businessAddress.addressLine2 || null,
            pinCode: vendor.details.businessAddress.pincode || null,
            city: vendor.details.businessAddress.city || null,
            state: vendor.details.businessAddress.state || null,
            panCard: vendor.details.panCardDocumentUrl || null,
            panCardId: vendor.details.panCardDocumentId || null,
            registrationCertificate:
              vendor.details.businessCertificateUrl || null,
            registrationCertificateId:
              vendor.details.businessCertificateId || null,
          }
          : null,
        authorisedPersonDetails: vendor.details.authorisedPersonDetails
          ? {
            name: vendor.details.authorisedPersonDetails.name || null,
            mobileNumber:
              vendor.details.authorisedPersonDetails.mobileNumber || null,
            email: vendor.details.authorisedPersonDetails.email || null,
            panCard: vendor.details.authorizedPersonPanCardUrl || null,
            panCardId: vendor.details.authorizedPersonPanCardId || null,
            aadharCard: vendor.details.authorizedPersonAadharCardUrl || null,
            aadharCardId: vendor.details.authorizedPersonAadharCardId || null,
          }
          : null,
        gstNumber: vendor.details.gstNumber,
        selfDeclared: vendor.details.selfDeclared ?? false,
        gstCertificate: vendor.details.gstCertificate || undefined,
        gstCertificateId: vendor.details.gstCertificateId || undefined,
        brands: vendor.details.brands,
        bankDetails: vendor.details.accountNumber
          ? {
            accountNumber: vendor.details.accountNumber,
            ifscCode: vendor.details.ifscCode,
            accountHolderName: vendor.details.accountHolderName,
          }
          : null,
        verificationStatus: vendor.details.verificationStatus,
        platforms: ssoUserData?.platforms?.map((p: any) => p.platform) || [],
        phoneVerified: vendor.mobileIsVerified || !!ssoUserData,
        emailVerified: vendor.emailIsVerified,
        isActive: vendor.details.isActive,
        deviceId: ssoUserData?.devices?.[0]?.deviceId || null,
        fcmToken: ssoUserData?.devices?.[0]?.fcmToken || null,
        hashToken: ssoUserData?.devices?.[0]?.hashToken || null,
        isNewProfile: false,
        hasVendorProfile: true,
        isCompleted: vendor.details.isCompleted ?? false,
        onboardingStep: vendor.details.onboardingStep,
        onboarding: onboardingStatus,
        createdAt: vendor.createdAt,
        updatedAt: vendor.updatedAt,
      };

      return data;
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
    keycloakUserId: string,
    businessData: CreateBusinessDetailsDto,
    authHeader?: string,
  ): Promise<VendorProfileResponseDto> {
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
        vendor.details.gstCertificateId = businessData.gstCertificateId;
      } else if (businessData.selfDeclared) {
        vendor.details.hasGST = false;
        vendor.details.gstNumber = undefined;
        vendor.details.gstCertificate = undefined;
        vendor.details.gstCertificateId = undefined;
      }

      // Store S3 URLs directly + Media IDs (if provided)
      vendor.details.panCardDocumentUrl = businessData.businessDetails.panCard;
      vendor.details.panCardDocumentId = businessData.businessDetails.panCardId;

      vendor.details.businessCertificateUrl =
        businessData.businessDetails.registrationCertificate;
      vendor.details.businessCertificateId =
        businessData.businessDetails.registrationCertificateId;

      vendor.details.authorizedPersonPanCardUrl =
        businessData.authorisedPersonDetails.panCard;
      vendor.details.authorizedPersonPanCardId =
        businessData.authorisedPersonDetails.panCardId;

      vendor.details.authorizedPersonAadharCardUrl =
        businessData.authorisedPersonDetails.aadharCard;
      vendor.details.authorizedPersonAadharCardId =
        businessData.authorisedPersonDetails.aadharCardId;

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

      const onboardingStatus = this.calculateOnboardingStatus(vendor);

      const data: VendorProfileResponseDto = {
        id: vendor.id,
        aavakUserId: keycloakUserId,
        phone: vendor.mobile || ssoUserData?.phone || null,
        email: vendor.email,
        fullName: vendor.fullName,
        businessName: vendor.details.businessName,
        businessAddress: vendor.details.businessAddress
          ? {
            name: vendor.details.businessName || null,
            addressLine1: vendor.details.businessAddress.street || null,
            addressLine2: vendor.details.businessAddress.addressLine2 || null,
            pinCode: vendor.details.businessAddress.pincode || null,
            city: vendor.details.businessAddress.city || null,
            state: vendor.details.businessAddress.state || null,
            panCard: vendor.details.panCardDocumentUrl || null,
            panCardId: vendor.details.panCardDocumentId || null,
            registrationCertificate:
              vendor.details.businessCertificateUrl || null,
            registrationCertificateId:
              vendor.details.businessCertificateId || null,
          }
          : null,
        authorisedPersonDetails: vendor.details.authorisedPersonDetails
          ? {
            name: vendor.details.authorisedPersonDetails.name || null,
            mobileNumber:
              vendor.details.authorisedPersonDetails.mobileNumber || null,
            email: vendor.details.authorisedPersonDetails.email || null,
            panCard: vendor.details.authorizedPersonPanCardUrl || null,
            panCardId: vendor.details.authorizedPersonPanCardId || null,
            aadharCard: vendor.details.authorizedPersonAadharCardUrl || null,
            aadharCardId: vendor.details.authorizedPersonAadharCardId || null,
          }
          : null,
        gstNumber: vendor.details.gstNumber,
        selfDeclared: vendor.details.selfDeclared ?? false,
        gstCertificate: vendor.details.gstCertificate || undefined,
        gstCertificateId: vendor.details.gstCertificateId || undefined,
        brands: vendor.details.brands || undefined,
        bankDetails: vendor.details.accountNumber
          ? {
            accountNumber: vendor.details.accountNumber,
            ifscCode: vendor.details.ifscCode,
            accountHolderName: vendor.details.accountHolderName,
          }
          : null,
        verificationStatus: vendor.details.verificationStatus,
        platforms: ssoUserData?.platforms?.map((p: any) => p.platform) || [],
        phoneVerified: vendor.mobileIsVerified || !!ssoUserData,
        emailVerified: vendor.emailIsVerified,
        isActive: vendor.details.isActive,
        deviceId: ssoUserData?.devices?.[0]?.deviceId || null,
        fcmToken: ssoUserData?.devices?.[0]?.fcmToken || null,
        hashToken: ssoUserData?.devices?.[0]?.hashToken || null,
        isNewProfile: false,
        hasVendorProfile: true,
        isCompleted: vendor.details.isCompleted ?? false,
        onboardingStep: vendor.details.onboardingStep,
        onboarding: onboardingStatus,
        createdAt: vendor.createdAt,
        updatedAt: vendor.updatedAt,
      };

      return data;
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
    try {
      // Check if vendor profile exists by vendor.id (not keycloakUserId!)
      const vendorProfile = await this.vendorRepository.findOne({
        where: { id: vendorId },
        relations: ['details'],
      });

      if (!vendorProfile) {
        throw new NotFoundException('Vendor not found');
      }

      // hasVendorProfile = true only if basic profile is complete (fullName + acceptedTC)
      const hasVendorProfile = !!(
        vendorProfile.fullName && vendorProfile.details?.acceptedTC
      );
      const onboardingStatus = this.calculateOnboardingStatus(vendorProfile);

      const data: VendorProfileResponseDto = {
        id: vendorProfile.id,
        aavakUserId: vendorProfile.keycloakUserId, // Still return keycloakUserId for reference
        phone: vendorProfile.mobile || null,
        email: vendorProfile.email || undefined,
        fullName: vendorProfile.fullName || undefined,
        businessName: vendorProfile.details?.businessName || undefined,
        businessAddress: vendorProfile.details?.businessAddress
          ? {
            name: vendorProfile.details.businessName || null,
            addressLine1:
              vendorProfile.details.businessAddress.street || null,
            addressLine2:
              vendorProfile.details.businessAddress.addressLine2 || null,
            pinCode: vendorProfile.details.businessAddress.pincode || null,
            city: vendorProfile.details.businessAddress.city || null,
            state: vendorProfile.details.businessAddress.state || null,
            panCard: vendorProfile.details.panCardDocumentUrl || null,
            panCardId: vendorProfile.details.panCardDocumentId || null,
            registrationCertificate:
              vendorProfile.details.businessCertificateUrl || null,
            registrationCertificateId:
              vendorProfile.details.businessCertificateId || null,
          }
          : null,
        authorisedPersonDetails: vendorProfile.details?.authorisedPersonDetails
          ? {
            name: vendorProfile.details.authorisedPersonDetails.name || null,
            mobileNumber:
              vendorProfile.details.authorisedPersonDetails.mobileNumber ||
              null,
            email:
              vendorProfile.details.authorisedPersonDetails.email || null,
            panCard: vendorProfile.details.authorizedPersonPanCardUrl || null,
            panCardId:
              vendorProfile.details.authorizedPersonPanCardId || null,
            aadharCard:
              vendorProfile.details.authorizedPersonAadharCardUrl || null,
            aadharCardId:
              vendorProfile.details.authorizedPersonAadharCardId || null,
          }
          : null,
        gstNumber: vendorProfile.details?.gstNumber || undefined,
        selfDeclared: vendorProfile.details?.selfDeclared ?? false,
        gstCertificate: vendorProfile.details?.gstCertificate || undefined,
        gstCertificateId: vendorProfile.details?.gstCertificateId || undefined,
        brands: vendorProfile.details?.brands || undefined,
        bankDetails: vendorProfile.details?.accountNumber
          ? {
            accountNumber: vendorProfile.details.accountNumber,
            ifscCode: vendorProfile.details.ifscCode,
            accountHolderName: vendorProfile.details.accountHolderName,
            bankProof: vendorProfile.details.bankProofDocumentUrl || null,
            bankProofId: vendorProfile.details.bankProofDocumentId || null,
          }
          : null,
        verificationStatus:
          vendorProfile.details?.verificationStatus || 'pending',
        platforms: [], // No longer from SSO - can be added to vendor entity if needed
        phoneVerified: vendorProfile.mobileIsVerified ?? false,
        emailVerified: vendorProfile.emailIsVerified ?? false,
        isActive: vendorProfile.details?.isActive ?? false,
        deviceId: null, // No longer from SSO
        fcmToken: null, // No longer from SSO
        hashToken: null, // No longer from SSO
        isNewProfile: !hasVendorProfile,
        hasVendorProfile,
        isCompleted: vendorProfile.details?.isCompleted ?? false,
        onboardingStep: vendorProfile.details?.onboardingStep ?? 0,
        onboarding: onboardingStatus,
        createdAt: vendorProfile.createdAt || new Date(),
        updatedAt: vendorProfile.updatedAt || new Date(),
      };

      return data;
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

  async submitForVerification(
    keycloakUserId: string,
    notes?: string,
    authHeader?: string,
  ): Promise<VendorProfileResponseDto> {
    try {
      const vendor = await this.vendorRepository.findOne({
        where: { keycloakUserId },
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

      // Sync mobile information from SSO to vendor record if available
      try {
        if (ssoUserData?.phone && vendor.mobile !== ssoUserData.phone) {
          vendor.mobile = ssoUserData.phone;
          vendor.mobileIsVerified = true;
          await this.vendorRepository.save(vendor);
        }
      } catch (err) {
        console.log('Failed to sync vendor mobile from SSO:', err);
      }

      const finalOnboardingStatus = this.calculateOnboardingStatus(vendor);

      const data: VendorProfileResponseDto = {
        id: vendor.id,
        aavakUserId: keycloakUserId,
        phone: vendor.mobile || ssoUserData?.phone || null,
        email: vendor.email,
        fullName: vendor.fullName,
        businessName: vendor.details.businessName,
        businessAddress: vendor.details.businessAddress
          ? {
            name: vendor.details.businessName || null,
            addressLine1: vendor.details.businessAddress.street || null,
            addressLine2: vendor.details.businessAddress.addressLine2 || null,
            pinCode: vendor.details.businessAddress.pincode || null,
            city: vendor.details.businessAddress.city || null,
            state: vendor.details.businessAddress.state || null,
            panCard: vendor.details.panCardDocumentUrl || null,
            panCardId: vendor.details.panCardDocumentId || null,
            registrationCertificate:
              vendor.details.businessCertificateUrl || null,
            registrationCertificateId:
              vendor.details.businessCertificateId || null,
          }
          : null,
        authorisedPersonDetails: vendor.details.authorisedPersonDetails
          ? {
            name: vendor.details.authorisedPersonDetails.name || null,
            mobileNumber:
              vendor.details.authorisedPersonDetails.mobileNumber || null,
            email: vendor.details.authorisedPersonDetails.email || null,
            panCard: vendor.details.authorizedPersonPanCardUrl || null,
            panCardId: vendor.details.authorizedPersonPanCardId || null,
            aadharCard: vendor.details.authorizedPersonAadharCardUrl || null,
            aadharCardId: vendor.details.authorizedPersonAadharCardId || null,
          }
          : null,
        gstNumber: vendor.details.gstNumber,
        selfDeclared: vendor.details.selfDeclared ?? false,
        gstCertificate: vendor.details.gstCertificate || undefined,
        gstCertificateId: vendor.details.gstCertificateId || undefined,
        brands: vendor.details.brands,
        bankDetails: vendor.details.accountNumber
          ? {
            accountNumber: vendor.details.accountNumber,
            ifscCode: vendor.details.ifscCode,
            accountHolderName: vendor.details.accountHolderName,
          }
          : null,
        verificationStatus: vendor.details.verificationStatus,
        platforms: ssoUserData?.platforms?.map((p: any) => p.platform) || [],
        phoneVerified: vendor.mobileIsVerified || !!ssoUserData,
        emailVerified: vendor.emailIsVerified,
        isActive: vendor.details.isActive,
        deviceId: ssoUserData?.devices?.[0]?.deviceId || null,
        fcmToken: ssoUserData?.devices?.[0]?.fcmToken || null,
        hashToken: ssoUserData?.devices?.[0]?.hashToken || null,
        isNewProfile: false,
        hasVendorProfile: true,
        isCompleted: vendor.details.isCompleted ?? false,
        onboardingStep: vendor.details.onboardingStep,
        onboarding: finalOnboardingStatus,
        createdAt: vendor.createdAt,
        updatedAt: vendor.updatedAt,
      };

      return data;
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

  private getDocumentUrlsForStep(
    vendor: Vendor | null,
    stepNumber: number,
  ): Record<string, string | string[] | undefined> {
    if (!vendor?.details || vendor.details.verificationStatus === 'verified') {
      return {};
    }

    const documents: Record<string, string | string[] | undefined> = {};

    try {
      switch (stepNumber) {
        case 2: // Business Details step
          // Business PAN card
          if (vendor.details.panCardDocumentUrl) {
            documents.businessPanCardUrl = vendor.details.panCardDocumentUrl;
          }

          // Business registration certificate
          if (vendor.details.businessCertificateUrl) {
            documents.businessCertificateUrl =
              vendor.details.businessCertificateUrl;
          }

          // Authorized person PAN card
          if (vendor.details.authorizedPersonPanCardUrl) {
            documents.authorizedPersonPanCardUrl =
              vendor.details.authorizedPersonPanCardUrl;
          }

          // Authorized person Aadhar card
          if (vendor.details.authorizedPersonAadharCardUrl) {
            documents.authorizedPersonAadharCardUrl =
              vendor.details.authorizedPersonAadharCardUrl;
          }

          // GST certificate (if applicable)
          if (vendor.details.gstCertificate) {
            documents.gstCertificate = vendor.details.gstCertificate;
          }
          break;

        case 3: // Brand Details step
          if (vendor.details.brands && vendor.details.brands.length > 0) {
            const brandUrls: string[] = [];
            for (const brand of vendor.details.brands) {
              if (
                brand.brandDocumentUrls &&
                brand.brandDocumentUrls.length > 0
              ) {
                brandUrls.push(...brand.brandDocumentUrls);
              }
            }
            if (brandUrls.length > 0) {
              documents.brandDocuments = brandUrls;
            }
          }
          break;

        case 4: // Bank Details step
          if (vendor.details.bankProofDocumentUrl) {
            documents.bankProofUrl = vendor.details.bankProofDocumentUrl;
          }
          break;
      }
    } catch (error) {
      console.log(`Failed to get document URLs for step ${stepNumber}:`, error);
    }

    return documents;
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
    if (!vendor?.details?.panCardDocumentId)
      step2Requirements.push('Business PAN card document');
    if (!vendor?.details?.authorizedPersonPanCardId)
      step2Requirements.push('Authorized person PAN card document');
    if (!vendor?.details?.authorizedPersonAadharCardId)
      step2Requirements.push('Authorized person Aadhar card document');
    if (!vendor?.details?.businessCertificateId)
      step2Requirements.push('Business registration certificate');
    if (vendor?.details?.hasGST && !vendor?.details?.gstCertificateId)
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
        if (!brand.selectedCategories || brand.selectedCategories.length === 0)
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
          vendor?.details?.panCardDocumentId &&
          vendor?.details?.authorizedPersonPanCardId &&
          vendor?.details?.authorizedPersonAadharCardId &&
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
          vendor?.details?.brands &&
          vendor.details.brands.length > 0 &&
          vendor.details.brands.every(
            (brand) =>
              !!(
                brand.brandName &&
                brand.natureOfBusiness &&
                brand.selectedCategories?.length > 0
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
      completedSteps,
      totalSteps,
      steps,
      completionPercentage,
      nextStep,
      canProceedToVerification,
    };
  }

  private validateStepDocuments(
    vendorId: string,
    documentIds: string[],
  ): boolean {
    // Document ownership validation is handled during upload
    // URLs stored in vendor_details are trusted to belong to the vendor
    const validIds = documentIds.filter((id) => id);
    return validIds.length > 0;
  }

  private bindDocumentsToVendor(
    vendorId: string,
    documentIds: string[],
  ): Promise<void> {
    // Filter out empty/undefined IDs
    const validIds = documentIds.filter((id) => id);

    if (validIds.length === 0) {
      return Promise.resolve();
    }
    return Promise.resolve();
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
   * List vendors with filters and pagination (for admin service)
   */
  async listVendors(filters: {
    search?: string;
    status?: string;
    verificationStatus?: string;
    onboardingStep?: number;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{ data: any[]; meta: any }> {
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
        queryBuilder.andWhere('details.verificationStatus = :verificationStatus', {
          verificationStatus: filters.verificationStatus,
        });
      }

      // Active status filter
      if (filters.status === 'active') {
        queryBuilder.andWhere('details.isActive = :isActive', { isActive: true });
      } else if (filters.status === 'inactive') {
        queryBuilder.andWhere('details.isActive = :isActive', { isActive: false });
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
    adminNotes: string,
    verifiedBy: string,
  ): Promise<any> {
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
  ): Promise<any> {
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
    meta: any;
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
}
