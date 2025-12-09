import { IsString, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateBankDetailsDto {
  @ApiProperty({ example: '1234567890' })
  @IsString()
  accountNumber: string;

  @ApiProperty({ example: 'SBIN0001234' })
  @IsString()
  ifscCode: string;

  @ApiProperty({ example: 'John Doe' })
  @IsString()
  accountHolderName: string;

  @ApiProperty({
    example: 'https://bucket.s3.amazonaws.com/vendor-documents/bank-proof.pdf',
    description: 'Bank proof document S3 URL (cancelled cheque/bank statement)',
  })
  @IsString()
  bankProofDocument: string;

  @ApiProperty({
    required: false,
    example: 'uuid-12345',
    description: 'Bank proof document media ID for audit trail (optional)',
  })
  @IsOptional()
  @IsString()
  bankProofDocumentId?: string;
}
