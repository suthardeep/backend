import {
  IsOptional,
  IsString,
  IsUUID,
  IsInt,
  IsEnum,
  Min,
  Max,
  IsNumber,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiHideProperty } from '@nestjs/swagger';

export enum SortByEnum {
  PRICE = 'price',
  RATING = 'rating',
  POPULARITY = 'popularity',
  NEWEST = 'newest',
}

export enum SortOrderEnum {
  ASC = 'asc',
  DESC = 'desc',
}

export class PublicProductListQueryDto {
  // CMS Filters
  @ApiHideProperty()
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiHideProperty()
  @IsOptional()
  @IsUUID()
  brandId?: string;

  @ApiHideProperty()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  priceMin?: number;

  @ApiHideProperty()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  priceMax?: number;

  @ApiHideProperty()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(5)
  ratingMin?: number;

  @ApiHideProperty()
  @IsOptional()
  @IsString()
  tags?: string;

  // Variant Filters
  @ApiHideProperty()
  @IsOptional()
  @IsString()
  size?: string;

  @ApiHideProperty()
  @IsOptional()
  @IsString()
  color?: string;

  @ApiHideProperty()
  @IsOptional()
  @IsString()
  targetAge?: string;

  @ApiHideProperty()
  @IsOptional()
  @IsEnum(['Unisex', 'Male', 'Female'])
  targetGender?: string;

  // Search
  @ApiProperty({
    description: 'Keyword search in product name, description, tags',
    required: false,
    example: 'samsung galaxy',
  })
  @IsOptional()
  @IsString()
  search?: string;

  // Sorting
  @ApiHideProperty()
  @IsOptional()
  @IsEnum(SortByEnum)
  sortBy?: SortByEnum;

  @ApiHideProperty()
  @IsOptional()
  @IsEnum(SortOrderEnum)
  sortOrder?: SortOrderEnum;

  // Pagination
  @ApiProperty({
    description: 'Page number',
    required: false,
    default: 1,
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiProperty({
    description: 'Items per page',
    required: false,
    default: 20,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
