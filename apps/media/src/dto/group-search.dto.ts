import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../../../common/src/dto/pagination-query.dto';

export class GroupSearchDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Search by group name',
    example: 'vendor-documents',
  })
  @IsOptional()
  @IsString()
  search?: string;
}
