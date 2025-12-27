import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RejectProductDto {
  @ApiProperty({
    description: 'Rejection reason',
    example: 'Product images are not clear. Please upload high-quality images.',
    minLength: 10,
    maxLength: 1000,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(10)
  @MaxLength(1000)
  rejectionReason: string;

  @ApiProperty({
    description: 'Fields that need correction',
    example: ['mediaUrls', 'description'],
    required: false,
    type: [String],
  })
  @IsArray()
  @IsOptional()
  @IsString({ each: true })
  rejectedFields?: string[];
}
