import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsNumber,
  IsBoolean,
  IsOptional,
  ValidateNested,
  IsUrl,
  Min,
  Max,
  IsArray,
  IsDateString,
  IsIn,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  PlatformEnum,
  BannerRatioEnum,
  BannerTypeEnum,
  ScreenTypeEnum,
} from '../../../../common/src/enums/cms.enum';
import { CtaConfigDto } from './create-section.dto';

export class CreateBannerDto {
  @ApiProperty({ example: 'Summer Sale 2025' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ enum: PlatformEnum })
  @IsEnum(PlatformEnum)
  platform: PlatformEnum;

  @ApiProperty({ enum: BannerTypeEnum, default: BannerTypeEnum.ORGANIC })
  @IsEnum(BannerTypeEnum)
  @IsOptional()
  bannerType?: BannerTypeEnum;

  @ApiProperty({ enum: ScreenTypeEnum, example: ScreenTypeEnum.HOME })
  @IsEnum(ScreenTypeEnum)
  @IsNotEmpty()
  screenType: ScreenTypeEnum;

  @ApiProperty({
    example: 5,
    description: 'Show banner after this many rows/items (0 = top of page)',
  })
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  displayIndex: number;

  @ApiProperty({
    type: [String],
    required: false,
    example: ['state_mh', 'state_gj'],
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  stateIds?: string[];

  @ApiProperty({ example: '2025-12-23T00:00:00Z' })
  @IsDateString()
  @IsNotEmpty()
  startTime: string;

  @ApiProperty({ example: '2025-12-31T23:59:59Z' })
  @IsDateString()
  @IsNotEmpty()
  endTime: string;

  @ApiProperty({ enum: BannerRatioEnum })
  @IsEnum(BannerRatioEnum)
  ratio: BannerRatioEnum;

  @ApiProperty({ example: 12, minimum: 0, maximum: 50 })
  @IsNumber()
  @Min(0)
  @Max(50)
  roundness: number;

  @ApiProperty({ example: 'https://cdn.example.com/banner.jpg' })
  @IsString()
  @IsUrl()
  @IsNotEmpty()
  mediaUrl: string;

  @ApiProperty({ enum: ['IMAGE', 'VIDEO'], default: 'IMAGE' })
  @IsIn(['IMAGE', 'VIDEO'])
  @IsOptional()
  mediaType?: 'IMAGE' | 'VIDEO';

  @ApiProperty({ type: CtaConfigDto })
  @ValidateNested()
  @Type(() => CtaConfigDto)
  @IsNotEmpty()
  ctaConfig: CtaConfigDto;

  @ApiProperty({ required: false, example: 'Holiday campaign banner' })
  @IsString()
  @IsOptional()
  note?: string;

  @ApiProperty({ required: false, example: true })
  @IsBoolean()
  @IsOptional()
  active?: boolean;
}
