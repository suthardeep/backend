import { IsString, IsObject, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateBusinessDetailsDto {
  @ApiProperty({ example: 'ABC Business Ltd' })
  @IsString()
  businessName: string;

  @ApiProperty({ required: false, example: 'TAX123456' })
  @IsOptional()
  @IsString()
  taxId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsObject()
  businessAddress?: {
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
}
