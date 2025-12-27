import { ApiProperty } from '@nestjs/swagger';

/**
 * Standard pagination metadata response
 * Use this for all paginated API responses across services
 */
export class PaginationMetaDto {
    @ApiProperty({ description: 'Current page number', example: 1 })
    currentPage: number;

    @ApiProperty({ description: 'Number of items per page', example: 10 })
    pageSize: number;

    @ApiProperty({ description: 'Total number of pages', example: 5 })
    totalPages: number;

    @ApiProperty({ description: 'Number of items in current page', example: 10 })
    currentRows: number;

    @ApiProperty({ description: 'Total number of items across all pages', example: 47 })
    totalRows: number;

    @ApiProperty({ description: 'Whether there is a next page', example: true })
    hasNextPage: boolean;

    @ApiProperty({ description: 'Whether there is a previous page', example: false })
    hasPrevPage: boolean;
}

/**
 * Generic paginated response wrapper
 * Use this to wrap any paginated list response
 * 
 * Example usage:
 * ```typescript
 * class VendorListResponseDto extends PaginatedResponseDto<VendorListItemDto> {
 *   @ApiProperty({ type: [VendorListItemDto] })
 *   data: VendorListItemDto[];
 * }
 * ```
 */
export class PaginatedResponseDto<T> {
    @ApiProperty({ description: 'Array of items for current page' })
    data: T[];

    @ApiProperty({ type: PaginationMetaDto, description: 'Pagination metadata' })
    meta: PaginationMetaDto;
}
