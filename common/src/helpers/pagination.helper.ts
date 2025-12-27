import { PaginationMetaDto, PaginatedResponseDto } from '../dto/pagination-response.dto';

export class PaginationHelper {
  /**
   * Calculate skip value for database query
   */
  static getSkip(page: number, pageSize: number): number {
    return (page - 1) * pageSize;
  }

  /**
   * Ensure pageSize doesn't exceed maximum
   */
  static normalizePageSize(pageSize: number, max: number = 100): number {
    return Math.min(pageSize, max);
  }

  /**
   * Build standard pagination metadata
   */
  static buildMeta(
    page: number,
    pageSize: number,
    totalRows: number,
    currentRows: number,
  ): PaginationMetaDto {
    const totalPages = Math.ceil(totalRows / pageSize);

    return {
      currentPage: page,
      pageSize,
      totalPages,
      currentRows,
      totalRows,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    };
  }

  /**
   * Build complete paginated response
   */
  static buildResponse<T>(
    data: T[],
    page: number,
    pageSize: number,
    totalRows: number,
  ): PaginatedResponseDto<T> {
    return {
      data,
      meta: this.buildMeta(page, pageSize, totalRows, data.length),
    };
  }
}
