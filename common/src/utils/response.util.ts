import { HttpStatus } from '@nestjs/common';
import {
  ApiResponseDto,
  PaginatedApiResponseDto,
  PaginationMetaDto,
} from '../dto/api-response.dto';

export class ResponseUtil {
  /**
   * Create a standardized success response
   */
  static success<T>(
    data: T,
    message?: string | string[],
    statusCode: HttpStatus = HttpStatus.OK,
  ): ApiResponseDto<T> {
    return new ApiResponseDto(
      statusCode,
      data,
      message || ResponseUtil.getDefaultSuccessMessage(statusCode),
    );
  }

  /**
   * Create a standardized created response
   */
  static created<T>(data: T, message?: string | string[]): ApiResponseDto<T> {
    return new ApiResponseDto(
      HttpStatus.CREATED,
      data,
      message || 'Resource created successfully',
    );
  }

  /**
   * Create a standardized error response
   */
  static error(
    message: string | string[],
    statusCode: HttpStatus = HttpStatus.BAD_REQUEST,
    data: any = null,
  ): ApiResponseDto<any> {
    return new ApiResponseDto(statusCode, data, message);
  }

  /**
   * Create a paginated response
   */
  static paginated<T>(
    data: T[],
    meta: PaginationMetaDto,
    message?: string | string[],
  ): PaginatedApiResponseDto<T> {
    return new PaginatedApiResponseDto(
      HttpStatus.OK,
      data,
      meta,
      message || 'Resources retrieved successfully',
    );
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

  private static getDefaultSuccessMessage(statusCode: HttpStatus): string {
    switch (statusCode) {
      case HttpStatus.CREATED:
        return 'Resource created successfully';
      case HttpStatus.OK:
        return 'Operation completed successfully';
      case HttpStatus.NO_CONTENT:
        return 'Resource deleted successfully';
      default:
        return 'Operation completed successfully';
    }
  }
}
