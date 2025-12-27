import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsEnum,
  IsBoolean,
  IsArray,
  ValidateNested,
  IsNotEmpty,
  IsNumber,
  Min,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import {
  PlatformEnum,
  BannerTypeEnum,
  ScreenTypeEnum,
} from '../../../../common/src/enums/cms.enum';
import { PaginationQueryDto } from '../../../../common/src/dto/pagination-query.dto';

// Admin List Query
export class BannerListQueryDto extends PaginationQueryDto {
  // Inherits: page, currentPage, pageSize, search, sortByField, isAscending

  @ApiProperty({ enum: PlatformEnum, required: false })
  @IsEnum(PlatformEnum)
  @IsOptional()
  platform?: PlatformEnum;

  @ApiProperty({ enum: BannerTypeEnum, required: false })
  @IsEnum(BannerTypeEnum)
  @IsOptional()
  bannerType?: BannerTypeEnum;

  @ApiProperty({ enum: ScreenTypeEnum, required: false })
  @IsEnum(ScreenTypeEnum)
  @IsOptional()
  screenType?: ScreenTypeEnum;

  @ApiProperty({ required: false, description: 'Filter by active status' })
  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => value === 'true')
  active?: boolean;
}

// Public Banner Query
export class PublicBannerQueryDto {
  @ApiProperty({ enum: PlatformEnum })
  @IsEnum(PlatformEnum)
  platform: PlatformEnum;

  @ApiProperty({ enum: ScreenTypeEnum })
  @IsEnum(ScreenTypeEnum)
  screenType: ScreenTypeEnum;

  @ApiProperty({ required: false, example: 'state_mh' })
  @IsString()
  @IsOptional()
  stateId?: string;
}

// Update Ranks DTO
export class BannerRankItemDto {
  @ApiProperty({ example: 'uuid-here' })
  @IsString()
  @IsNotEmpty()
  bannerId: string;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @Min(0)
  rank: number;
}

export class UpdateBannerRanksDto {
  @ApiProperty({ type: [BannerRankItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BannerRankItemDto)
  banners: BannerRankItemDto[];
}
