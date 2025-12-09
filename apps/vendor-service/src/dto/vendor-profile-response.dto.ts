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

export class BrandDetailDto {
  brandName: string;
  natureOfBusiness: string;
  selectedCategories: string[];
  website?: string;
  socialMedia?: string;
  brandDocumentIds?: string[]; // Legacy: Media IDs for audit
  brandDocumentUrls?: string[]; // S3 URLs (primary)
}

export class VendorProfileResponseDto {
  id: string;
  aavakUserId: string;
  phone?: string;
  email?: string;
  fullName?: string;
  businessName?: string;
  taxId?: string;
  gstNumber?: string;
  panNumber?: string;
  brands?: BrandDetailDto[];
  businessAddress?: {
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
  accountNumber?: string;
  ifscCode?: string;
  accountHolderName?: string;
  verificationStatus: string;
  platforms?: string[];
  phoneVerified?: boolean;
  emailVerified?: boolean;
  isActive: boolean;
  deviceId?: string;
  fcmToken?: string;
  hashToken?: string;
  isCompleted: boolean;
  onboardingStep: number;

  // Document URLs (S3 - Primary)
  panCardDocumentUrl?: string;
  businessCertificateUrl?: string;
  gstCertificateUrl?: string;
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
