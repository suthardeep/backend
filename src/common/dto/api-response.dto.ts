import { ApiProperty } from '@nestjs/swagger';

export class ApiResponseDto<T = any> {
  @ApiProperty({
    description: 'HTTP status code',
    example: 200,
  })
  statusCode: number;

  @ApiProperty({
    description: 'Response data',
    example: {},
  })
  data: T;

  @ApiProperty({
    description: 'Response message(s)',
    oneOf: [
      { type: 'string' },
      { type: 'array', items: { type: 'string' } },
    ],
    example: 'Operation completed successfully',
  })
  message: string | string[];

  constructor(statusCode: number, data: T, message: string | string[]) {
    this.statusCode = statusCode;
    this.data = data;
    this.message = message;
  }
}

export class PaginationMetaDto {
  @ApiProperty({ description: 'Current page number (1-indexed)' })
  currentPage: number;

  @ApiProperty({ description: 'Number of items per page' })
  pageSize: number;

  @ApiProperty({ description: 'Total number of pages' })
  totalPages: number;

  @ApiProperty({ description: 'Number of items in current page' })
  currentRows: number;

  @ApiProperty({ description: 'Total number of items' })
  totalRows: number;

  @ApiProperty({ description: 'Whether there is a next page' })
  hasNextPage: boolean;

  @ApiProperty({ description: 'Whether there is a previous page' })
  hasPrevPage: boolean;
}

export class PaginatedDataDto<T = any> {
  @ApiProperty({ description: 'Array of data items', isArray: true })
  data: T[];

  @ApiProperty({ description: 'Pagination metadata' })
  meta: PaginationMetaDto;
}

export class PaginatedApiResponseDto<T = any> extends ApiResponseDto<PaginatedDataDto<T>> {
  constructor(
    statusCode: number,
    data: T[],
    meta: PaginationMetaDto,
    message: string | string[]
  ) {
    super(statusCode, { data, meta }, message);
  }
}