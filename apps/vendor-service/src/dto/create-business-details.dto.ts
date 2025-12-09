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
    required: false,
    example: '550e8400-e29b-41d4-a716-446655440000',
    description:
      'Business PAN card media file UUID (optional, for audit trail)',
  })
  @IsOptional()
  @IsUUID()
  panCardId?: string;

  @ApiProperty({
    example: 'https://bucket.s3.amazonaws.com/vendor-documents/certificate.pdf',
    description: 'Business registration certificate S3 URL',
  })
  @IsString()
  registrationCertificate: string;

  @ApiProperty({
    required: false,
    example: '550e8400-e29b-41d4-a716-446655440001',
    description:
      'Registration certificate media file UUID (optional, for audit trail)',
  })
  @IsOptional()
  @IsUUID()
  registrationCertificateId?: string;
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
    required: false,
    example: '550e8400-e29b-41d4-a716-446655440002',
    description:
      'Authorized person PAN card media file UUID (optional, for audit trail)',
  })
  @IsOptional()
  @IsUUID()
  panCardId?: string;

  @ApiProperty({
    example:
      'https://bucket.s3.amazonaws.com/vendor-documents/person-aadhar.pdf',
    description: 'Authorized person Aadhar card S3 URL',
  })
  @IsString()
  aadharCard: string;

  @ApiProperty({
    required: false,
    example: '550e8400-e29b-41d4-a716-446655440003',
    description:
      'Authorized person Aadhar card media file UUID (optional, for audit trail)',
  })
  @IsOptional()
  @IsUUID()
  aadharCardId?: string;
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
      panCardId: '550e8400-e29b-41d4-a716-446655440000',
      registrationCertificate:
        'https://bucket.s3.amazonaws.com/vendor-documents/business-cert.pdf',
      registrationCertificateId: '550e8400-e29b-41d4-a716-446655440001',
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
      panCardId: '550e8400-e29b-41d4-a716-446655440002',
      aadharCard:
        'https://bucket.s3.amazonaws.com/vendor-documents/person-aadhar.pdf',
      aadharCardId: '550e8400-e29b-41d4-a716-446655440003',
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
  gstCertificateUrl?: string;

  @ApiProperty({
    required: false,
    example: '550e8400-e29b-41d4-a716-446655440004',
    description: 'GST certificate media file UUID (optional, for audit trail)',
  })
  @IsOptional()
  @IsUUID()
  gstCertificateId?: string;
}
