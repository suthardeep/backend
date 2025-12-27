import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';
import { PaginationQueryDto } from '../../../../common/src/dto/pagination-query.dto';

export class UpdateSectionDto {
  // All fields from CreateSectionDto are optional for partial updates
  // We'll use PartialType in the actual implementation
}

export class ToggleActiveDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  active: boolean;
}

export class ListSectionsQueryDto extends PaginationQueryDto {
  // Inherits: page, currentPage, pageSize, search, sortByField, isAscending

  @ApiProperty({
    required: false,
    example: 'PRODUCT',
    description: 'Filter by content source type',
  })
  @IsOptional()
  @IsString()
  sourceType?: string;

  @ApiProperty({
    required: false,
    example: 'PRODUCT',
    description: 'Filter by section type',
  })
  @IsOptional()
  @IsString()
  sectionType?: string;

  @ApiProperty({
    required: false,
    example: true,
    description: 'Filter by active status',
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  @IsBoolean()
  active?: boolean;
}
