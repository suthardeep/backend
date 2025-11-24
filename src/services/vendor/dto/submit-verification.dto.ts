import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SubmitVerificationDto {
  @ApiProperty({
    description: 'Additional notes for the admin review',
    required: false,
    example: 'All documents have been uploaded. Please review for approval.',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}
