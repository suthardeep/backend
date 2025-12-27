import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsBoolean,
  IsOptional,
  IsUrl,
  IsArray,
  Matches,
  ArrayNotEmpty,
} from 'class-validator';
import { PlatformEnum } from '../../../../common/src/enums/cms.enum';

export class CreateHomepageDto {
  @ApiProperty({ enum: PlatformEnum })
  @IsEnum(PlatformEnum)
  @IsNotEmpty()
  platform: PlatformEnum;

  @ApiProperty({ required: false })
  @IsString()
  @IsUrl()
  @IsOptional()
  heroImage?: string;

  // Intro Section Colors
  @ApiProperty({ required: false, example: 'modern' })
  @IsString()
  @IsOptional()
  appStyling?: string;

  @ApiProperty({ example: '#FF5722' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  searchColor: string;

  @ApiProperty({ example: '#FFFFFF' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  textColor: string;

  @ApiProperty({ example: '#2196F3' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  primaryColor: string;

  @ApiProperty({ example: '#FFC107' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  secondaryColor: string;

  // Background Section Colors
  @ApiProperty({ example: '#F5F5F5' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  backgroundColor: string;

  @ApiProperty({ example: '#E0E0E0' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  imageBgColor: string;

  // Notification Section Colors
  @ApiProperty({ example: '#FF5722' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  notificationIconColor: string;

  @ApiProperty({ example: '#212121' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  notificationTextColor: string;

  @ApiProperty({ example: '#FFFFFF' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  notificationBackgroundColor: string;

  @ApiProperty({ example: '#FAFAFA' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  notificationImageBgColor: string;

  // Location Section Colors
  @ApiProperty({ example: '#4CAF50' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  locationChangeColor: string;

  @ApiProperty({ example: '#2196F3' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  locationCtaModalColor: string;

  @ApiProperty({ example: '#FF9800' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  locationIconColor: string;

  @ApiProperty({ example: '#757575' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  locationAddressColor: string;

  // Additional FoodBoss colors
  @ApiProperty({ example: '#F5F5F5' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  searchBackgroundColor: string;

  @ApiProperty({ example: '#212121' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  searchForegroundColor: string;

  @ApiProperty({ example: '#757575' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  searchIconsColor: string;

  @ApiProperty({ example: '#616161' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  secondaryTextColor: string;

  @ApiProperty({ example: '#E0E0E0' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  shimmerColor: string;

  @ApiProperty({ example: '#2196F3' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsNotEmpty()
  loadingIndicatorColor: string;

  // Section management
  @ApiProperty({
    type: [String],
    example: ['section-uuid-1', 'section-uuid-2'],
  })
  @IsArray()
  @IsString({ each: true })
  @ArrayNotEmpty()
  sections: string[];

  // Version management
  @ApiProperty({ example: 'v_1.0' })
  @IsString()
  @IsNotEmpty()
  version: string;

  // State/Zone filtering
  @ApiProperty({ required: false, example: 'state_mh' })
  @IsString()
  @IsOptional()
  stateId?: string;

  // Priority flag
  @ApiProperty({ default: false })
  @IsBoolean()
  @IsOptional()
  isPriority?: boolean;

  // Active status
  @ApiProperty({ default: true })
  @IsBoolean()
  @IsOptional()
  active?: boolean;
}
