import { IsString, IsObject, IsOptional, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateBusinessDetailsDto {
  @ApiProperty({ required: false, example: '12ABCDE1234F1Z5' })
  @IsOptional()
  @IsString()
  gstNumber?: string;

  @ApiProperty({ example: 'ABC Business Ltd' })
  @IsString()
  businessName: string;

  @ApiProperty({
    required: false,
    description: 'Business address object',
    example: {
      addressLine1: '123 MG Road',
      addressLine2: 'Near Central Market',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560001',
    },
  })
  @IsOptional()
  @IsObject()
  businessAddress?: {
    addressLine1?: string;
    street: string;
    addressLine2?: string;
    city: string;
    state: string;
    pincode: string;
  };

  @ApiProperty({
    example: false,
    description: 'Whether vendor has declared no GST',
  })
  @IsBoolean()
  selfDeclared: boolean;

  @ApiProperty({
    example: 'uuid-string-here',
    description: 'PAN card document ID from media service',
  })
  @IsString()
  panCardDocumentId: string;

  @ApiProperty({
    example: 'uuid-string-here',
    description:
      'Business registration certificate document ID from media service',
  })
  @IsString()
  businessCertificateId: string;

  @ApiProperty({
    required: false,
    example: 'uuid-string-here',
    description:
      'GST certificate document ID from media service (required if hasGST = true)',
  })
  @IsOptional()
  @IsString()
  gstCertificateId?: string;
}
