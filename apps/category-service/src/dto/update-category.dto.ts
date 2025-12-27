import { PartialType, OmitType } from '@nestjs/mapped-types';
import { CreateCategoryDto } from './create-category.dto';
import {
  IsOptional,
  IsBoolean,
  ValidateNested,
  IsUUID,
  IsString,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CategoryConfigDto } from './category-config.dto';
import { Type } from 'class-transformer';

export class UpdateCategoryDto extends PartialType(
  OmitType(CreateCategoryDto, ['parentId', 'children'] as const),
) {
  @ApiPropertyOptional({
    description: 'Whether category is active',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Category image URL' })
  @IsOptional()
  @IsString()
  image?: string;
}

// Mirrors create structure but with optional id for updates
export class CategoryUpdateNodeDto {
  @ApiPropertyOptional({
    description: 'Category ID (provide for update, omit for create)',
  })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiPropertyOptional({ description: 'Category name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Category image URL' })
  @IsOptional()
  @IsString()
  image?: string;

  @ApiPropertyOptional({
    description: 'Child categories',
    type: [CategoryUpdateNodeDto],
  })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => CategoryUpdateNodeDto)
  children?: CategoryUpdateNodeDto[];
}

export class UpdateCategoryTreeDto {
  @ApiPropertyOptional({ description: 'Main category details' })
  @IsOptional()
  @ValidateNested()
  @Type(() => UpdateCategoryDto)
  category?: UpdateCategoryDto;

  @ApiPropertyOptional({
    description:
      'Complete sub-categories array. Items with ID are updated, items without ID are created, missing items are deleted.',
    type: [CategoryUpdateNodeDto],
  })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => CategoryUpdateNodeDto)
  subCategories?: CategoryUpdateNodeDto[];

  @ApiPropertyOptional({ description: 'Category configuration' })
  @IsOptional()
  @ValidateNested()
  @Type(() => CategoryConfigDto)
  config?: CategoryConfigDto;
}
