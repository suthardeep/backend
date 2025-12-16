// apps/media/src/dto/media-filter.dto.ts
import { IsOptional, IsString, IsNumber, Min, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiHideProperty } from '@nestjs/swagger';
import { PlatformType } from '../../../../common/src/enums';

export class MediaFilterDto {
  @ApiProperty({
    required: false,
    default: 1,
    description: 'Page number (1-indexed)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiProperty({
    required: false,
    default: 10,
    description: 'Number of items per page',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  pageSize?: number = 10;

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
