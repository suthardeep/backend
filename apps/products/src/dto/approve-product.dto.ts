import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ApproveProductDto {
  @ApiProperty({
    description: 'Optional admin notes',
    example: 'Product approved after verification',
    required: false,
    maxLength: 1000,
  })
  @IsString()
  @IsOptional()
  @MaxLength(1000)
  adminNotes?: string;
}
