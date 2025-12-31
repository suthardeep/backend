import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';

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
    description: 'Title for the rejection',
    example: 'Document Verification Failed',
  })
  @IsString()
  rejectionTitle: string;

  @ApiProperty({
    description: 'Detailed description of why the vendor was rejected',
    example: 'GST certificate is expired. Please upload a valid certificate.',
  })
  @IsString()
  rejectionDescription: string;
}
