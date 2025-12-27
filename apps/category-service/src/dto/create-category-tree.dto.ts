import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsArray,
  ValidateNested,
  IsOptional,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CategoryConfigDto } from './category-config.dto';

export class CategoryBasicDto {
  @ApiProperty({ description: 'Category name', example: 'Clothing' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Category image',
    example: 'https://example.com/clothing.jpg',
    required: false,
  })
  @IsOptional()
  @IsString()
  image?: string;
}

export class SubCategoryDto extends CategoryBasicDto {
  @ApiPropertyOptional({
    description: 'Child categories',
    type: [CategoryBasicDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CategoryBasicDto)
  children?: CategoryBasicDto[];
}

export class CreateCategoryTreeDto {
  @ApiProperty({ description: 'Main category details' })
  @ValidateNested()
  @Type(() => CategoryBasicDto)
  category: CategoryBasicDto;

  @ApiProperty({
    description: 'Sub categories',
    type: [SubCategoryDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SubCategoryDto)
  subCategories: SubCategoryDto[];

  @ApiProperty({ description: 'Category configuration (business rules)' })
  @ValidateNested()
  @Type(() => CategoryConfigDto)
  config: CategoryConfigDto;
}
