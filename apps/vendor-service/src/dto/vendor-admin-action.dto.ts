import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsArray } from 'class-validator';

export class VerifyVendorDto {
  @ApiPropertyOptional({
    description: 'Optional admin notes for verification',
    example: 'All documents verified successfully',
  })
  @IsOptional()
  @IsString()
  adminNotes?: string;
}

export class RejectVendorDto {
  @ApiProperty({
    description: 'Reason for rejecting the vendor',
    example: 'GST certificate is expired. Please upload a valid certificate.',
  })
  @IsString()
  rejectionReason: string;

  @ApiPropertyOptional({
    description:
      'Specific fields that need correction using JSON path notation (e.g., "businessAddress.panCard", "brands[0].documents")',
    example: ['businessAddress.panCard', 'bankDetails.bankProof'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  rejectedFields?: string[];
}
