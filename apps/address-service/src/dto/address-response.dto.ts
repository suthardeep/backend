import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AddressType } from '../entities/address.entity';

export class AddressResponseDto {
  @ApiProperty({ example: 'addr-uuid-123' })
  id: string;

  @ApiProperty({ example: 'customer-uuid-456' })
  customerId: string;

  @ApiProperty({ example: 'John Doe' })
  fullName: string;

  @ApiProperty({ example: '+919876543210' })
  phone: string;

  @ApiProperty({ example: 'Flat 101, Building A' })
  addressLine1: string;

  @ApiPropertyOptional({ example: 'Near City Mall', nullable: true })
  addressLine2?: string;

  @ApiPropertyOptional({ example: 'Opposite Metro Station', nullable: true })
  landmark?: string;

  @ApiProperty({ example: 'Mumbai' })
  city: string;

  @ApiProperty({ example: 'Maharashtra' })
  state: string;

  @ApiProperty({ example: '400001' })
  pincode: string;

  @ApiProperty({ example: 'India' })
  country: string;

  @ApiProperty({ enum: AddressType, example: AddressType.HOME })
  addressType: AddressType;

  @ApiPropertyOptional({ example: 19.07609, nullable: true })
  latitude?: number;

  @ApiPropertyOptional({ example: 72.877426, nullable: true })
  longitude?: number;

  @ApiProperty({ example: false })
  isDefault: boolean;

  @ApiProperty({ example: '2025-12-27T10:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2025-12-27T12:00:00.000Z' })
  updatedAt: Date;
}
