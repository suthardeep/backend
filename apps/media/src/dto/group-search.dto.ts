import { IsOptional, IsString, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../../../common/src/dto/pagination-query.dto';
import { PlatformType } from '../../../../common/src/enums/platform-type.enum';

export class GroupSearchDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Search by group name',
    example: 'vendor-documents',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter by platform type',
    enum: PlatformType,
  })
  @IsOptional()
  @IsEnum(PlatformType)
  platformType?: PlatformType;

  @ApiPropertyOptional({
    description: 'Filter by account ID',
  })
  @IsOptional()
  @IsString()
  accountId?: string;
}
