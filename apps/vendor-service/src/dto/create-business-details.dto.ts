import {
  IsString,
  IsObject,
  IsOptional,
  IsBoolean,
  ValidateNested,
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
    example: 'uuid-business-pan-document-id',
    description: 'Business PAN card document ID from media service',
  })
  @IsString()
  panCard: string;

  @ApiProperty({
    example: 'uuid-business-certificate-id',
    description:
      'Business registration certificate document ID from media service',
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
    example: 'uuid-person-pan-document-id',
    description: 'Authorized person PAN card document ID from media service',
  })
  @IsString()
  panCard: string;

  @ApiProperty({
    example: 'uuid-person-aadhar-document-id',
    description: 'Authorized person Aadhar card document ID from media service',
  })
  @IsString()
  aadharCard: string;
}

export class CreateBusinessDetailsDto {
  @ApiProperty({
    type: BusinessDetailsDto,
    description: 'Business details including name, address, and document IDs',
    example: {
      name: 'ABC Business Ltd',
      addressLine1: '123 MG Road',
      addressLine2: 'Near Central Market',
      pinCode: '560001',
      city: 'Bengaluru',
      state: 'Karnataka',
      panCard: 'uuid-business-pan-document-id',
      registrationCertificate: 'uuid-business-certificate-id',
    },
  })
  @ValidateNested()
  @Type(() => BusinessDetailsDto)
  businessDetails: BusinessDetailsDto;

  @ApiProperty({
    type: AuthorisedPersonDetailsDto,
    description:
      'Authorized person details including contact info and document IDs',
    example: {
      name: 'John Doe',
      mobileNumber: '9876543210',
      email: 'john@example.com',
      panCard: 'uuid-person-pan-document-id',
      aadharCard: 'uuid-person-aadhar-document-id',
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
    example: 'uuid-string-here',
    description:
      'GST certificate document ID from media service (required if hasGST = true)',
  })
  @IsOptional()
  @IsString()
  gstCertificateId?: string;
}
