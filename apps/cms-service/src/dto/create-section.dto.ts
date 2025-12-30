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
  Matches,
  IsArray,
  ArrayMinSize,
  ArrayMaxSize,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  TextAlignEnum,
  FontStyleEnum,
  DisplayTypeEnum,
  CtaTypeEnum,
  ActionTypeEnum,
  GradientDirectionEnum,
  SourceTypeEnum,
} from '../../../../common/src/enums/cms.enum';

// ===== TEXT DECORATION =====
export class TextDecorationDto {
  @ApiProperty({ example: '#1A1A1A' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  color: string;

  @ApiProperty({ enum: TextAlignEnum })
  @IsEnum(TextAlignEnum)
  align: TextAlignEnum;

  @ApiProperty({ example: 24, minimum: 10, maximum: 72 })
  @IsNumber()
  @Min(10)
  @Max(72)
  size: number;

  @ApiProperty({ enum: FontStyleEnum, example: FontStyleEnum.BOLD })
  @IsEnum(FontStyleEnum)
  fontStyle: FontStyleEnum;
}

// ===== TARGET ITEM (Used in CTA) =====
export class TargetItemDto {
  @ApiProperty({ example: 'cat_123' })
  @IsString()
  @IsNotEmpty()
  id: string;

  @ApiProperty({ example: 'Electronics' })
  @IsString()
  @IsNotEmpty()
  name: string;
}

// ===== CTA CONFIG (Type-safe discriminated union) =====
export class CtaConfigDto {
  @ApiProperty({ enum: CtaTypeEnum })
  @IsEnum(CtaTypeEnum)
  ctaType: CtaTypeEnum;

  @ApiProperty({ required: false })
  @ValidateIf((o: unknown) => {
    const obj = o as { ctaType?: string };
    return obj.ctaType === CtaTypeEnum.TEXT_BUTTON;
  })
  @IsString()
  @IsNotEmpty()
  label?: string;

  @ApiProperty({ enum: ActionTypeEnum })
  @IsEnum(ActionTypeEnum)
  actionType: ActionTypeEnum;

  // Future-proof: array of targets with id and name
  @ApiProperty({ type: [TargetItemDto], example: [{ id: 'cat_123', name: 'Electronics' }] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TargetItemDto)
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  targets: TargetItemDto[];
}

// ===== CONTENT CONFIG (Separated concerns) =====
export class ContentConditionDto {
  @ApiProperty({ example: 'price' })
  @IsString()
  @IsNotEmpty()
  field: string;

  @ApiProperty({ example: 'gt' })
  @IsString()
  @IsNotEmpty()
  operator: string;

  @ApiProperty({ example: 1000 })
  @IsNotEmpty()
  value: any;
}

export class SelectedItemDto {
  @ApiProperty({ example: 'e151747d-639f-4312-b73d-6cfe8dc37c43' })
  @IsString()
  @IsNotEmpty()
  id: string;

  @ApiProperty({ example: 'Product Name' })
  @IsString()
  @IsNotEmpty()
  name: string;
}

export class ContentConfigDto {
  @ApiProperty({ enum: SourceTypeEnum })
  @IsEnum(SourceTypeEnum)
  sourceType: SourceTypeEnum;

  @ApiProperty({ example: 'MANUAL', enum: ['MANUAL', 'CONDITION'] })
  @IsString()
  @IsNotEmpty()
  selectionType: 'MANUAL' | 'CONDITION';

  @ApiProperty({ required: false, type: [SelectedItemDto] })
  @ValidateIf((o: unknown) => {
    const obj = o as { selectionType?: string };
    return obj.selectionType === 'MANUAL';
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SelectedItemDto)
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  selectedItems?: SelectedItemDto[];

  @ApiProperty({ required: false, type: [ContentConditionDto] })
  @ValidateIf((o: unknown) => {
    const obj = o as { selectionType?: string };
    return obj.selectionType === 'CONDITION';
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ContentConditionDto)
  conditions?: ContentConditionDto[];

  @ApiProperty({ required: false, example: 10 })
  @IsNumber()
  @IsOptional()
  limit?: number;

  @ApiProperty({ required: false, example: 'rating:desc' })
  @IsString()
  @IsOptional()
  sort?: string;
}

// ===== DISPLAY SETTINGS (Type-specific fields) =====
export class DisplaySettingsDto {
  @ApiProperty({ enum: DisplayTypeEnum })
  @IsEnum(DisplayTypeEnum)
  displayType: DisplayTypeEnum;

  // SLIDER
  @ValidateIf((o: unknown) => {
    const obj = o as { displayType?: string };
    return obj.displayType === DisplayTypeEnum.SLIDER;
  })
  @IsNumber()
  @Min(1000)
  @Max(10000)
  @IsOptional()
  interval?: number;

  @ValidateIf((o: unknown) => {
    const obj = o as { displayType?: string };
    return obj.displayType === DisplayTypeEnum.SLIDER;
  })
  @IsBoolean()
  @IsOptional()
  autoPlay?: boolean;

  @ValidateIf((o: unknown) => {
    const obj = o as { displayType?: string };
    return obj.displayType === DisplayTypeEnum.SLIDER;
  })
  @IsBoolean()
  @IsOptional()
  showDots?: boolean;

  @ValidateIf((o: unknown) => {
    const obj = o as { displayType?: string };
    return obj.displayType === DisplayTypeEnum.SLIDER;
  })
  @IsBoolean()
  @IsOptional()
  showArrows?: boolean;

  // HORIZONTAL_LIST
  @ValidateIf((o: unknown) => {
    const obj = o as { displayType?: string };
    return obj.displayType === DisplayTypeEnum.HORIZONTAL_LIST;
  })
  @IsNumber()
  @Min(1)
  @Max(3)
  @IsOptional()
  numberOfLines?: number;

  @ValidateIf((o: unknown) => {
    const obj = o as { displayType?: string };
    return obj.displayType === DisplayTypeEnum.HORIZONTAL_LIST;
  })
  @IsNumber()
  @Min(0)
  @Max(50)
  @IsOptional()
  spacing?: number;

  @ValidateIf((o: unknown) => {
    const obj = o as { displayType?: string };
    return obj.displayType === DisplayTypeEnum.HORIZONTAL_LIST;
  })
  @IsNumber()
  @Min(100)
  @Max(500)
  @IsOptional()
  itemWidth?: number;

  // GRID
  @ValidateIf((o: unknown) => {
    const obj = o as { displayType?: string };
    return obj.displayType === DisplayTypeEnum.GRID;
  })
  @IsNumber()
  @Min(1)
  @Max(6)
  @IsOptional()
  columnsMax?: number;

  @ValidateIf((o: unknown) => {
    const obj = o as { displayType?: string };
    return obj.displayType === DisplayTypeEnum.GRID;
  })
  @IsNumber()
  @Min(1)
  @Max(10)
  @IsOptional()
  rowsMax?: number;

  @ValidateIf((o: unknown) => {
    const obj = o as { displayType?: string };
    return obj.displayType === DisplayTypeEnum.GRID;
  })
  @IsNumber()
  @Min(0)
  @Max(50)
  @IsOptional()
  gridSpacing?: number;
}

// ===== SECTION STYLING =====
export class GradientStopDto {
  @ApiProperty({ example: '#FF5722' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  color: string;

  @ApiProperty({ example: 0, minimum: 0, maximum: 100 })
  @IsNumber()
  @Min(0)
  @Max(100)
  percentage: number;
}

export class GradientConfigDto {
  @ApiProperty({ type: [GradientStopDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GradientStopDto)
  @ArrayMinSize(2)
  @ArrayMaxSize(5)
  stops: GradientStopDto[];

  @ApiProperty({ enum: GradientDirectionEnum })
  @IsEnum(GradientDirectionEnum)
  direction: GradientDirectionEnum;
}

export class SectionStylingDto {
  @ApiProperty({ example: '#FFFFFF' })
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  backgroundColor: string;

  @ApiProperty({ example: false })
  @IsBoolean()
  hasGradient: boolean;

  @ApiProperty({ required: false, type: GradientConfigDto })
  @ValidateIf((o: unknown) => {
    const obj = o as { hasGradient?: boolean };
    return obj.hasGradient === true;
  })
  @ValidateNested()
  @Type(() => GradientConfigDto)
  @IsOptional()
  gradientConfig?: GradientConfigDto;

  @ApiProperty({ example: 12, minimum: 0, maximum: 50 })
  @IsNumber()
  @Min(0)
  @Max(50)
  roundness: number;

  @ApiProperty({ required: false })
  @IsString()
  @IsUrl()
  @IsOptional()
  backgroundImageUrl?: string;
}

// ===== MAIN CREATE SECTION DTO =====
export class CreateSectionDto {
  @ApiProperty({ example: 'Featured Products' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ required: false, example: 'Handpicked for you' })
  @IsString()
  @IsOptional()
  subtitle?: string;

  @ApiProperty({ enum: SourceTypeEnum, example: SourceTypeEnum.PRODUCT })
  @IsEnum(SourceTypeEnum)
  @IsNotEmpty()
  sectionType: SourceTypeEnum;

  @ApiProperty({ required: false })
  @IsString()
  @IsUrl()
  @IsOptional()
  logoUrl?: string;

  @ApiProperty({ type: TextDecorationDto })
  @ValidateNested()
  @Type(() => TextDecorationDto)
  @IsNotEmpty()
  titleDecoration: TextDecorationDto;

  @ApiProperty({ required: false, type: TextDecorationDto })
  @ValidateNested()
  @Type(() => TextDecorationDto)
  @IsOptional()
  subtitleDecoration?: TextDecorationDto;

  @ApiProperty({ type: ContentConfigDto })
  @ValidateNested()
  @Type(() => ContentConfigDto)
  @IsNotEmpty()
  contentConfig: ContentConfigDto;

  @ApiProperty({ required: false, example: false })
  @IsBoolean()
  @IsOptional()
  hasCta?: boolean;

  @ApiProperty({ required: false, type: CtaConfigDto })
  @ValidateIf((o: unknown) => {
    const obj = o as { hasCta?: boolean };
    return obj.hasCta === true;
  })
  @ValidateNested()
  @Type(() => CtaConfigDto)
  @IsOptional()
  ctaConfig?: CtaConfigDto;

  @ApiProperty({ type: DisplaySettingsDto })
  @ValidateNested()
  @Type(() => DisplaySettingsDto)
  @IsNotEmpty()
  displaySettings: DisplaySettingsDto;

  @ApiProperty({ type: SectionStylingDto })
  @ValidateNested()
  @Type(() => SectionStylingDto)
  @IsNotEmpty()
  sectionStyling: SectionStylingDto;

  @ApiProperty({ required: false, example: true })
  @IsBoolean()
  @IsOptional()
  active?: boolean;
}
