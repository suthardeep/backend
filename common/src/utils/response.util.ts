import { HttpStatus } from '@nestjs/common';
import { PaginationMetaDto } from '../dto/api-response.dto';

/**
 * ResponseUtil - Helper for creating controller responses
 * Returns raw objects that will be wrapped by TransformInterceptor
 * Following foodboss pattern
 */
export class ResponseUtil {
  /**
   * Create a success response with data
   * Returns raw object for interceptor to wrap
   */
  static success<T = any>(
    data: T,
    message?: string | string[],
    statusCode?: HttpStatus,
  ): any {
    // Return simple object - interceptor will wrap it
    return typeof data === 'object' && data !== null
      ? { message: message || 'Operation completed successfully', ...data }
      : { message: message || 'Operation completed successfully', result: data };
  }

  /**
   * Create a created response
   * Returns raw object for interceptor to wrap
   */
  static created<T = any>(
    data: T,
    message?: string | string[],
  ): any {
    return typeof data === 'object' && data !== null
      ? { message: message || 'Resource created successfully', ...data }
      : { message: message || 'Resource created successfully', result: data };
  }

  /**
   * Create an error response (rarely used - exceptions are preferred)
   * Returns raw object for interceptor to wrap
   */
  static error(
    message: string | string[],
    statusCode?: HttpStatus,
    data: Record<string, unknown> | null = null,
  ): Record<string, unknown> {
    return {
      message,
      error: data,
    };
  }

  /**
   * Create a paginated response
   * Returns raw object with data and meta for interceptor to wrap
   */
  static paginated<T>(
    data: T[],
    meta: PaginationMetaDto,
    message?: string | string[],
  ): Record<string, unknown> {
    return {
      message: message || 'Resources retrieved successfully',
      data,
      meta,
    };
  }

  /**
   * Create pagination metadata
   */
  static createPaginationMeta(
    currentPage: number,
    pageSize: number,
    totalRows: number,
  ): PaginationMetaDto {
    const totalPages = Math.ceil(totalRows / pageSize);
    const currentRows = Math.min(
      pageSize,
      totalRows - (currentPage - 1) * pageSize,
    );

    return {
      currentPage,
      pageSize,
      totalPages,
      currentRows: Math.max(0, currentRows),
      totalRows,
      hasNextPage: currentPage < totalPages,
      hasPrevPage: currentPage > 1,
    };
  }
}
