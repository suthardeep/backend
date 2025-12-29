export class RejectionReasonDto {
  step: number;
  reason: string;
  failedField?: string;
  timestamp: Date;
  rejectedBy?: string;
}

export class RejectionHistoryItemDto {
  step: number;
  reason: string;
  timestamp: Date;
  rejectedBy?: string;
  resolvedAt?: Date;
}

export class BrandDocumentItemResponseDto {
  name: string;
  url: string;
}

export class BrandDocumentGroupResponseDto {
  groupName: string;
  documents: BrandDocumentItemResponseDto[];
}

export class BrandDetailDto {
  brandName: string;
  natureOfBusiness: string;
  selectedCategoryIds: string[];
  website?: string;
  socialMedia?: string;
  brandDocuments?: BrandDocumentGroupResponseDto[];
  brandLogo?: string;
}

export class VendorProfileResponseDto {
  id: string | null;
  aavakUserId: string;
  phone?: string | null;
  email?: string;
  fullName?: string;
  businessName?: string;
  taxId?: string;
  gstNumber?: string;
  panNumber?: string;
  selfDeclared?: boolean;
  brands?: BrandDetailDto[];
  businessDetails?: {
    name: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    pinCode: string | null;
    city: string | null;
    state: string | null;
    panCard: string | null;
    panCardId: string | null;
    registrationCertificate: string | null;
    registrationCertificateId: string | null;
  } | null;
  authorisedPersonDetails?: {
    name: string | null;
    mobileNumber: string | null;
    email: string | null;
    panCard: string | null;
    panCardId: string | null;
    aadharCard: string | null;
    aadharCardId: string | null;
  } | null;
  bankDetails?: {
    accountNumber: string;
    ifscCode?: string;
    accountHolderName?: string;
    bankProof?: string | null;
    bankProofId?: string | null;
  } | null;
  accountNumber?: string;
  ifscCode?: string;
  accountHolderName?: string;
  verificationStatus: string;
  platforms?: string[];
  phoneVerified?: boolean;
  emailVerified?: boolean;
  mobileIsVerified?: boolean;
  isActive: boolean;
  deviceId?: string | null;
  fcmToken?: string | null;
  hashToken?: string | null;
  isNewProfile?: boolean;
  hasVendorProfile?: boolean;
  isCompleted: boolean;
  onboardingStep: number;

  // Document URLs (S3 - Primary)
  panCardDocumentUrl?: string;
  businessCertificateUrl?: string;
  gstCertificate?: string;
  bankProofDocumentUrl?: string;
  authorizedPersonPanCardUrl?: string;
  authorizedPersonAadharCardUrl?: string;

  // Document IDs (Legacy - Audit/Reference)
  panCardDocumentId?: string;
  businessCertificateId?: string;
  gstCertificateId?: string;
  bankProofDocumentId?: string;
  authorizedPersonPanCardId?: string;
  authorizedPersonAadharCardId?: string;

  // Rejection tracking fields
  rejectionStep?: number;
  rejectionReason?: RejectionReasonDto;
  rejectionHistory?: RejectionHistoryItemDto[];
  lastRejectionAt?: Date;

  // Onboarding status
  onboarding?: {
    isCompleted: boolean;
    completedSteps: number;
    totalSteps: number;
    currentStep: number;
    completionPercentage: number;
    nextStep: string | null;
    canProceedToVerification: boolean;
    steps: Array<{
      step: number;
      name: string;
      description: string;
      completed: boolean;
      required: boolean;
      missingRequirements: string[];
      completedAt?: Date;
    }>;
  };

  submittedForVerificationAt?: Date;
  verificationNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export class VendorOnboardingResponse {
  statusCode: number;
  message: string;
  data: VendorProfileResponseDto;
}
