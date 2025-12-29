import {
  IsString,
  IsOptional,
  IsBoolean,
  ValidateNested,
  IsUUID,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class BusinessDetailsDto {
  @ApiProperty({ example: 'ABC Business Ltd' })
  @IsString()
  name: string;

  @ApiProperty({ example: '123 MG Road' })
  @IsString()
  addressLine1: string;

  @ApiProperty({ required: false, example: 'Near Central Market' })
  @IsOptional()
  @IsString()
  addressLine2?: string;

  @ApiProperty({ example: '560001' })
  @IsString()
  pinCode: string;

  @ApiProperty({ example: 'Bengaluru' })
  @IsString()
  city: string;

  @ApiProperty({ example: 'Karnataka' })
  @IsString()
  state: string;

  @ApiProperty({
    example: 'https://bucket.s3.amazonaws.com/vendor-documents/pan.pdf',
    description: 'Business PAN card S3 URL',
  })
  @IsString()
  panCard: string;

  @ApiProperty({
    example: 'https://bucket.s3.amazonaws.com/vendor-documents/certificate.pdf',
    description: 'Business registration certificate S3 URL',
  })
  @IsString()
  registrationCertificate: string;
}

export class AuthorisedPersonDetailsDto {
  @ApiProperty({ example: 'John Doe' })
  @IsString()
  name: string;

  @ApiProperty({ example: '9876543210' })
  @IsString()
  mobileNumber: string;

  @ApiProperty({ example: 'john@example.com' })
  @IsString()
  email: string;

  @ApiProperty({
    example: 'https://bucket.s3.amazonaws.com/vendor-documents/person-pan.pdf',
    description: 'Authorized person PAN card S3 URL',
  })
  @IsString()
  panCard: string;

  @ApiProperty({
    example:
      'https://bucket.s3.amazonaws.com/vendor-documents/person-aadhar.pdf',
    description: 'Authorized person Aadhar card S3 URL',
  })
  @IsString()
  aadharCard: string;
}

export class CreateBusinessDetailsDto {
  @ApiProperty({
    type: BusinessDetailsDto,
    description:
      'Business details including name, address, and S3 URLs for documents',
    example: {
      name: 'ABC Business Ltd',
      addressLine1: '123 MG Road',
      addressLine2: 'Near Central Market',
      pinCode: '560001',
      city: 'Bengaluru',
      state: 'Karnataka',
      panCard:
        'https://bucket.s3.amazonaws.com/vendor-documents/business-pan.pdf',
      registrationCertificate:
        'https://bucket.s3.amazonaws.com/vendor-documents/business-cert.pdf',
    },
  })
  @ValidateNested()
  @Type(() => BusinessDetailsDto)
  businessDetails: BusinessDetailsDto;

  @ApiProperty({
    type: AuthorisedPersonDetailsDto,
    description:
      'Authorized person details including contact info and S3 URLs for documents',
    example: {
      name: 'John Doe',
      mobileNumber: '9876543210',
      email: 'john@example.com',
      panCard:
        'https://bucket.s3.amazonaws.com/vendor-documents/person-pan.pdf',
      aadharCard:
        'https://bucket.s3.amazonaws.com/vendor-documents/person-aadhar.pdf',
    },
  })
  @ValidateNested()
  @Type(() => AuthorisedPersonDetailsDto)
  authorisedPersonDetails: AuthorisedPersonDetailsDto;

  @ApiProperty({ required: false, example: '12ABCDE1234F1Z5' })
  @IsOptional()
  @IsString()
  gstNumber?: string;

  @ApiProperty({
    example: false,
    description: 'Whether vendor has declared no GST',
  })
  @IsBoolean()
  selfDeclared: boolean;

  @ApiProperty({
    required: false,
    example:
      'https://bucket.s3.amazonaws.com/vendor-documents/gst-certificate.pdf',
    description: 'GST certificate S3 URL (required if gstNumber is provided)',
  })
  @IsOptional()
  @IsString()
  gstCertificate?: string;
}
