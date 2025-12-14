import { ApiProperty } from '@nestjs/swagger';

export class CategoryListPaginationDto {
  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  pageSize: number;
}

export class CategoryItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  slug: string;

  @ApiProperty({ required: false })
  description?: string;

  @ApiProperty({ required: false })
  image?: string;

  @ApiProperty({ required: false })
  parentId?: string;

  @ApiProperty()
  fullPath: string;

  @ApiProperty()
  level: number;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  displayOrder: number;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class CategoryListResponseDto {
  @ApiProperty({ type: [CategoryItemDto] })
  data: CategoryItemDto[];

  @ApiProperty({ type: CategoryListPaginationDto })
  pagination: CategoryListPaginationDto;
}
