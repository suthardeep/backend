import { ApiProperty } from '@nestjs/swagger';

export class CategoryListItemDto {
  @ApiProperty({ description: 'Category UUID' })
  id: string;

  @ApiProperty({ description: 'Category name' })
  name: string;

  @ApiProperty({ description: 'URL-friendly slug' })
  slug: string;

  @ApiProperty({
    description: 'Category images',
    type: [String],
    required: false,
  })
  images?: string[];

  @ApiProperty({ description: 'Number of direct subcategories' })
  subcategoryCount: number;

  @ApiProperty({ description: 'Number of child categories (grandchildren)' })
  childCategoryCount: number;

  @ApiProperty({ description: 'Whether category is active' })
  isActive: boolean;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: Date;
}
