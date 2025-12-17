import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsEnum, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../../../common/src';

export enum CategoryLevel {
  MAIN = 'MAIN', // Maps to 0
  SUB = 'SUB', // Maps to 1
  CHILD = 'CHILD', // Maps to 2
}

// Helper to convert string enum to number
export const CategoryLevelToNumber: Record<CategoryLevel, number> = {
  [CategoryLevel.MAIN]: 0,
  [CategoryLevel.SUB]: 1,
  [CategoryLevel.CHILD]: 2,
};

export class CategorySearchDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Search by category name',
    example: 'Clothing',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter by category level',
    enum: CategoryLevel,
    example: CategoryLevel.MAIN,
    enumName: 'CategoryLevel',
  })
  @IsOptional()
  @IsEnum(CategoryLevel)
  level?: CategoryLevel;

  @ApiPropertyOptional({
    description: 'Filter by parent category ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsString()
  parentId?: string;
}
