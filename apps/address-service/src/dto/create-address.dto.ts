import {
  IsString,
  IsOptional,
  IsEnum,
  IsNumber,
  IsBoolean,
  Min,
  Max,
  Matches,
  Length,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AddressType } from '../entities/address.entity';

export class CreateAddressDto {
  @ApiProperty({ example: 'John Doe' })
  @IsString()
  @Length(1, 100)
  fullName: string;

  @ApiProperty({ example: '+919876543210' })
  @IsString()
  @Matches(/^[+]?[0-9]{10,15}$/, {
    message: 'Phone must be a valid number with 10-15 digits',
  })
  phone: string;

  @ApiProperty({ example: 'Flat 101, Building A' })
  @IsString()
  @Length(1, 200)
  addressLine1: string;

  @ApiPropertyOptional({ example: 'Near City Mall' })
  @IsOptional()
  @IsString()
  @Length(0, 200)
  addressLine2?: string;

  @ApiPropertyOptional({ example: 'Opposite Metro Station' })
  @IsOptional()
  @IsString()
  @Length(0, 100)
  landmark?: string;

  @ApiProperty({ example: 'Mumbai' })
  @IsString()
  @Length(1, 100)
  city: string;

  @ApiProperty({ example: 'Maharashtra' })
  @IsString()
  @Length(1, 100)
  state: string;

  @ApiProperty({ example: '400001' })
  @IsString()
  @Matches(/^[0-9]{6}$/, { message: 'Pincode must be exactly 6 digits' })
  pincode: string;

  @ApiPropertyOptional({ example: 'India', default: 'India' })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional({ enum: AddressType, example: AddressType.HOME })
  @IsOptional()
  @IsEnum(AddressType)
  addressType?: AddressType;

  @ApiPropertyOptional({ example: 19.07609 })
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @ApiPropertyOptional({ example: 72.877426 })
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @ApiPropertyOptional({ example: false, default: false })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
