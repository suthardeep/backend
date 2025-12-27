import { ApiProperty } from '@nestjs/swagger';

/**
 * Response DTO for vendor verification action
 */
export class VendorVerificationResponseDto {
  @ApiProperty({ description: 'Success message' })
  message: string;

  @ApiProperty({ description: 'Vendor ID' })
  vendorId: string;

  @ApiProperty({ description: 'Verification status', example: 'verified' })
  verificationStatus: string;

  @ApiProperty({ description: 'Admin who performed the action' })
  verifiedBy: string;

  @ApiProperty({ description: 'Timestamp of verification' })
  verifiedAt: Date;
}

/**
 * Response DTO for vendor rejection action
 */
export class VendorRejectionResponseDto {
  @ApiProperty({ description: 'Success message' })
  message: string;

  @ApiProperty({ description: 'Vendor ID' })
  vendorId: string;

  @ApiProperty({ description: 'Verification status', example: 'rejected' })
  verificationStatus: string;

  @ApiProperty({ description: 'Rejection reason' })
  rejectionReason: string;

  @ApiProperty({
    description: 'Fields that were rejected',
    type: [String],
    required: false,
  })
  rejectedFields?: string[];

  @ApiProperty({ description: 'Admin who performed the rejection' })
  rejectedBy: string;

  @ApiProperty({ description: 'Timestamp of rejection' })
  rejectedAt: Date;
}

/**
 * Response DTO for vendor list item
 */
export class VendorListItemDto {
  @ApiProperty({ description: 'Vendor ID' })
  id: string;

  @ApiProperty({ description: 'Keycloak user ID' })
  keycloakUserId: string;

  @ApiProperty({ description: 'Full name', required: false })
  fullName?: string;

  @ApiProperty({ description: 'Email', required: false })
  email?: string;

  @ApiProperty({ description: 'Mobile number', required: false })
  mobile?: string;

  @ApiProperty({ description: 'Business name', required: false })
  businessName?: string;

  @ApiProperty({ description: 'City from business address', required: false })
  city?: string;

  @ApiProperty({ description: 'State from business address', required: false })
  state?: string;

  @ApiProperty({ description: 'Verification status', example: 'pending' })
  verificationStatus: string;

  @ApiProperty({ description: 'Onboarding step', example: 0 })
  onboardingStep: number;

  @ApiProperty({ description: 'Whether onboarding is completed' })
  isCompleted: boolean;

  @ApiProperty({ description: 'Whether vendor is active' })
  isActive: boolean;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: Date;
}
