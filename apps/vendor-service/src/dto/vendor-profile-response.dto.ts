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
  businessAddress?: {
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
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

  createdAt: Date;
  updatedAt: Date;
}
