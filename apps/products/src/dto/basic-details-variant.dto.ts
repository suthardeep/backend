import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsInt, Min, IsOptional, IsEnum } from 'class-validator';

export class BasicDetailsVariantDto {
  @ApiProperty({
    description: 'Seller/Vendor SKU',
    example: 'VENDOR-SKU-001',
    required: false,
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  sellerSku?: string;

  @ApiProperty({
    description: 'Target age group',
    example: '20-59',
    required: false,
    maxLength: 50,
  })
  @IsOptional()
  @IsString()
  targetAge?: string;

  @ApiProperty({
    description: 'Target gender',
    enum: ['Unisex', 'Male', 'Female'],
    example: 'Unisex',
    required: false,
  })
  @IsOptional()
  @IsEnum(['Unisex', 'Male', 'Female'])
  targetGender?: string;

  @ApiProperty({
    description: 'Stock quantity',
    example: 100,
    required: false,
    minimum: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  quantity?: number;
}
