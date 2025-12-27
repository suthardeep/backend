import { ApiProperty } from '@nestjs/swagger';

export class ProductApprovalResponseDto {
  @ApiProperty({ description: 'Success message' })
  message: string;

  @ApiProperty({ description: 'Product ID' })
  productId: string;

  @ApiProperty({ description: 'Product status' })
  status: string;

  @ApiProperty({ description: 'Admin who approved' })
  approvedBy: string;

  @ApiProperty({ description: 'Approval timestamp' })
  approvedAt: Date;
}

export class ProductRejectionResponseDto {
  @ApiProperty({ description: 'Success message' })
  message: string;

  @ApiProperty({ description: 'Product ID' })
  productId: string;

  @ApiProperty({ description: 'Product status' })
  status: string;

  @ApiProperty({ description: 'Rejection reason' })
  rejectionReason: string;

  @ApiProperty({ description: 'Fields that need correction', required: false })
  rejectedFields?: string[];

  @ApiProperty({ description: 'Admin who rejected' })
  rejectedBy: string;

  @ApiProperty({ description: 'Rejection timestamp' })
  rejectedAt: Date;
}

export class ProductActivationResponseDto {
  @ApiProperty({ description: 'Success message' })
  message: string;

  @ApiProperty({ description: 'Product ID' })
  productId: string;

  @ApiProperty({ description: 'Product status' })
  status: string;
}
