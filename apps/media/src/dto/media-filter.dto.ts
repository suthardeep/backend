// apps/media/src/dto/media-filter.dto.ts
import { IsOptional, IsString, IsEnum } from 'class-validator';
import { ApiProperty, ApiHideProperty } from '@nestjs/swagger';
import { PlatformType } from '../../../../common/src/enums';
import { PaginationQueryDto } from '../../../../common/src/dto/pagination-query.dto';

export class MediaFilterDto extends PaginationQueryDto {
  @ApiProperty({
    required: false,
    description: 'Filter by group/folder name',
  })
  @IsOptional()
  @IsString()
  group?: string;

  @ApiProperty({
    required: false,
    description: 'Search by file name or original name',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiHideProperty()
  @IsOptional()
  @IsString()
  fetchAll?: string;

  @ApiProperty({
    required: false,
    enum: PlatformType,
    description: 'Filter by platform type (admin-only filter)',
  })
  @IsOptional()
  @IsEnum(PlatformType)
  platformType?: PlatformType;

  @ApiProperty({
    required: false,
    description:
      'Filter by specific account/entity ID within platform (admin-only filter). Can filter by vendor ID, customer ID, warehouse ID, etc.',
  })
  @IsOptional()
  @IsString()
  accountId?: string;
}
