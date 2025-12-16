import { ApiProperty } from '@nestjs/swagger';

export class PaginatedGroupsResponseDto {
  @ApiProperty({
    description: 'Array of group names',
    example: ['vendor-documents', 'licenses', 'products'],
    type: [String],
  })
  data: string[];

  @ApiProperty({
    description: 'Pagination metadata',
    example: {
      page: 1,
      pageSize: 10,
      total: 3,
      totalPages: 1,
      hasMore: false,
    },
  })
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
}
