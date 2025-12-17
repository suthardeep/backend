import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, Min, IsOptional } from 'class-validator';

export class PricingTierDto {
  @ApiProperty({
    description: 'Platform charges (percentage)',
    example: 2.5,
  })
  @IsNumber()
  @Min(0)
  platformCharges: number;

  @ApiProperty({
    description: 'Closing fee (flat amount)',
    example: 50,
  })
  @IsNumber()
  @Min(0)
  closingFee: number;

  @ApiProperty({
    description: 'Referral fee (percentage)',
    example: 5,
  })
  @IsNumber()
  @Min(0)
  referralFee: number;

  @ApiProperty({
    description: 'Aavak coins user gets (percentage of order value)',
    example: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  aavakCoins?: number;
}
