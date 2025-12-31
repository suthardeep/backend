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
  ValidateNested,
  IsNumber,
  Min,
  Max,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PlatformEnum } from '../../../../common/src/enums/cms.enum';

// ==================== Nested DTOs ====================

export class GradientColorDto {
  @ApiProperty({ example: '#6366F1', description: 'Hex color code' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  color: string;

  @ApiProperty({
    example: 20,
    minimum: 0,
    maximum: 100,
    description: 'Opacity percentage (0-100)',
  })
  @IsNumber()
  @Min(0)
  @Max(100)
  opacity: number;
}

export class HeroStylingDto {
  // Brand Colors (moved from root level)
  @ApiProperty({ example: '#6366F1', description: 'Primary brand color' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  primaryColor: string;

  @ApiProperty({ example: '#8B5CF6', description: 'Secondary brand color' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  secondaryColor: string;

  // Background configuration
  @ApiProperty({
    example: '#FFFFFF',
    description: 'Hero section background color',
  })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  backgroundColor: string;

  @ApiProperty({ example: true, description: 'Enable gradient overlay' })
  @IsBoolean()
  hasGradient: boolean;

  @ApiProperty({
    type: [GradientColorDto],
    required: false,
    description: 'Gradient colors with opacity',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GradientColorDto)
  @IsOptional()
  gradientColors?: GradientColorDto[];

  @ApiProperty({
    required: false,
    description: 'Hero background image URL',
  })
  @IsString()
  @IsUrl()
  @IsOptional()
  backgroundImageUrl?: string;

  @ApiProperty({
    required: false,
    description: 'Hero foreground image URL',
  })
  @IsString()
  @IsUrl()
  @IsOptional()
  heroImage?: string;
}

// ==================== Main DTO ====================

export class CreateHomepageDto {
  // ==================== Core Fields ====================

  @ApiProperty({ enum: PlatformEnum, example: 'FINTECH' })
  @IsEnum(PlatformEnum)
  @IsNotEmpty()
  platform: PlatformEnum;

  @ApiProperty({ example: 'v2.30' })
  @IsString()
  @IsNotEmpty()
  version: string;

  @ApiProperty({
    type: [String],
    description: 'Array of section IDs',
    example: ['section-uuid-1', 'section-uuid-2'],
  })
  @IsArray()
  @IsString({ each: true })
  @ArrayMinSize(1)
  sections: string[];

  // ==================== Status & State Fields ====================

  @ApiProperty({ example: true, description: 'Whether homepage is active' })
  @IsBoolean()
  @IsNotEmpty()
  isActive: boolean;

  @ApiProperty({
    example: true,
    description:
      'Whether homepage is published (only one can be published at a time)',
  })
  @IsBoolean()
  @IsNotEmpty()
  published: boolean;

  // ==================== Optional Metadata ====================

  @ApiProperty({ required: false, example: 'ui fix' })
  @IsString()
  @IsOptional()
  versionName?: string;

  @ApiProperty({ required: false, example: 'modern' })
  @IsString()
  @IsOptional()
  appStyling?: string;

  // ==================== Hero Styling (Required) ====================

  @ApiProperty({
    type: HeroStylingDto,
    description: 'Complete hero section styling configuration',
  })
  @ValidateNested()
  @Type(() => HeroStylingDto)
  @IsNotEmpty()
  heroStyling: HeroStylingDto;

  // ==================== Coins Configuration ====================

  @ApiProperty({ example: 'FINTECH', description: 'Coin type identifier' })
  @IsString()
  @IsOptional()
  coinType?: string;

  @ApiProperty({ example: '#FFFFFF', description: 'Coin badge text color' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsOptional()
  coinBadgeColor?: string;

  @ApiProperty({
    example: '#6366F1',
    description: 'Coin badge background color',
  })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsOptional()
  coinBackgroundColor?: string;

  // ==================== Color Configuration ====================

  // Search Section
  @ApiProperty({ example: '#111827', description: 'Search text color' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsOptional()
  searchTextColor?: string;

  @ApiProperty({ example: '#F9FAFB', description: 'Search background color' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsOptional()
  searchBackgroundColor?: string;

  @ApiProperty({ example: '#111827', description: 'Search foreground color' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsOptional()
  searchForegroundColor?: string;

  @ApiProperty({ example: '#6B7280', description: 'Search icon color' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsOptional()
  searchIconColor?: string;

  // Notification Section
  @ApiProperty({ example: '#111827', description: 'Notification icon color' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsOptional()
  notificationIconColor?: string;

  @ApiProperty({
    example: '#111827',
    description: 'Notification icon dot color',
  })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsOptional()
  notificationIconDotColor?: string;

  @ApiProperty({
    example: '#EF4444',
    description: 'Notification background color',
  })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsOptional()
  notificationBackgroundColor?: string;

  // Location Section
  @ApiProperty({ example: '#111827', description: 'Location icon color' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsOptional()
  locationIconColor?: string;

  @ApiProperty({ example: '#111827', description: 'Location type color' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsOptional()
  locationTypeColor?: string;

  @ApiProperty({ example: '#374151', description: 'Location address color' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  @IsOptional()
  locationAddressColor?: string;
}
