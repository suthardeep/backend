import { ApiProperty } from '@nestjs/swagger';

export class VendorListSimpleItemDto {
  @ApiProperty({ description: 'Vendor ID' })
  id: string;

  @ApiProperty({ description: 'Vendor full name' })
  fullName: string;

  @ApiProperty({ description: 'Vendor email' })
  email: string;
}
