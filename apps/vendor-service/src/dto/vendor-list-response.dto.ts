import { ApiProperty } from '@nestjs/swagger';

export class VendorListItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  email: string;

  @ApiProperty({ required: false })
  phone?: string;

  @ApiProperty({ required: false })
  businessName?: string;

  @ApiProperty({ required: false })
  verificationStatus?: string;

  @ApiProperty({ required: false })
  onboardingStep?: number;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class VendorListPaginationDto {
  @ApiProperty()
  total: number;

  @ApiProperty()
  skip: number;

  @ApiProperty()
  take: number;
}

export class VendorListResponseDto {
  @ApiProperty({ type: [VendorListItemDto] })
  data: VendorListItemDto[];

  @ApiProperty({ type: VendorListPaginationDto })
  pagination: VendorListPaginationDto;
}
