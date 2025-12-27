import { ApiProperty } from '@nestjs/swagger';
import { CategoryConfigDto } from './category-config.dto';

export class CategoryResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  slug: string;

  @ApiProperty({ required: false })
  parentId?: string;

  @ApiProperty()
  fullPath: string;

  @ApiProperty()
  level: number;

  @ApiProperty({ required: false })
  image?: string;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty({ type: [CategoryResponseDto], required: false })
  children?: CategoryResponseDto[];

  @ApiProperty({ type: () => CategoryConfigDto, required: false })
  config?: CategoryConfigDto;
}

export class CategoryTreeResponseDto {
  @ApiProperty()
  category: CategoryResponseDto;

  @ApiProperty({ type: [CategoryResponseDto] })
  subCategories: CategoryResponseDto[];

  @ApiProperty({ type: () => CategoryConfigDto, required: false })
  config?: CategoryConfigDto;
}
