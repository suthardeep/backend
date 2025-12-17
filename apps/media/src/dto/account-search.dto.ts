// apps/media/src/dto/account-search.dto.ts
import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../../../common/src/dto/pagination-query.dto';

export class AccountSearchDto extends PaginationQueryDto {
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
