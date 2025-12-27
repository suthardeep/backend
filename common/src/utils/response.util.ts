import { HttpStatus } from '@nestjs/common';

/**
 * ResponseUtil - Helper for creating controller responses
 * Returns raw objects that will be wrapped by TransformInterceptor
 * Use PaginationHelper for paginated responses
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
}
