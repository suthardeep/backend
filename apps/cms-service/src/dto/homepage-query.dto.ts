import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsBoolean } from 'class-validator';
import { Transform } from 'class-transformer';
import { PlatformEnum } from '../../../../common/src/enums/cms.enum';
import { PaginationQueryDto } from '../../../../common/src/dto/pagination-query.dto';

// Admin List Query
export class HomepageListQueryDto extends PaginationQueryDto {
  // Inherits: page, currentPage, pageSize, search, sortByField, isAscending

  @ApiProperty({ enum: PlatformEnum, required: false })
  @IsEnum(PlatformEnum)
  @IsOptional()
  platform?: PlatformEnum;

  @ApiProperty({
    enum: ['DRAFT', 'PUBLISHED'],
    required: false,
    description: 'Homepage publication status',
  })
  @IsString()
  @IsOptional()
  status?: string;

  @ApiProperty({ required: false, description: 'Filter by state ID' })
  @IsString()
  @IsOptional()
  stateId?: string;

  @ApiProperty({ required: false, description: 'Filter by active status' })
  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => value === 'true')
  active?: boolean;
}

// Public Query
export class HomepagePublicQueryDto {
  @ApiProperty({ enum: PlatformEnum })
  @IsEnum(PlatformEnum)
  platform: PlatformEnum;

  @ApiProperty({ required: false, example: 'state_mh' })
  @IsString()
  @IsOptional()
  stateId?: string;
}
