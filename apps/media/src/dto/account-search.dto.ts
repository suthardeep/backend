// apps/media/src/dto/account-search.dto.ts
import { IsOptional, IsNumber, Min, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class AccountSearchDto {
  @ApiProperty({
    required: false,
    type: Number,
    example: 1,
    description: 'Page number (1-indexed)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiProperty({
    required: false,
    type: Number,
    example: 10,
    description: 'Items per page',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  pageSize?: number = 10;

  @ApiProperty({
    required: false,
    type: String,
    example: 'john',
    description: 'Search by vendor name or email',
  })
  @IsOptional()
  @IsString()
  search?: string;
}
