import { IsString } from 'class-validator';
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
    example: 'uuid-string-here',
    description:
      'Bank proof document ID from media service (cancelled cheque/bank statement)',
  })
  @IsString()
  bankProofDocumentId: string;
}
