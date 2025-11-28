import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  HttpStatus,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Request, Response } from 'express';
import { ApiResponseDto } from '../dto/api-response.dto';

@Injectable()
export class ResponseInterceptor<T>
  implements NestInterceptor<T, ApiResponseDto<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponseDto<T>> {
    return next.handle().pipe(
      map((data: T) => {
        const response = context.switchToHttp().getResponse<Response>();
        const statusCode = response.statusCode || HttpStatus.OK;

        // If data is already in the correct format, return it as is
        if (
          data &&
          typeof data === 'object' &&
          'statusCode' in data &&
          'data' in data &&
          'message' in data
        ) {
          return data as ApiResponseDto<T>;
        }

        // Transform legacy response formats
        if (data && typeof data === 'object' && 'success' in data) {
          const legacyData = data as { data?: T; message?: string };
          return new ApiResponseDto(
            statusCode,
            legacyData.data || data,
            legacyData.message || 'Operation completed successfully',
          );
        }

        // Default transformation for raw data
        return new ApiResponseDto(
          statusCode,
          data,
          this.getDefaultMessage(statusCode, context),
        );
      }),
    );
  }

  private getDefaultMessage(
    statusCode: number,
    context: ExecutionContext,
  ): string {
    const request = context.switchToHttp().getRequest<Request>();
    const method = request.method;

    switch (statusCode as HttpStatus) {
      case HttpStatus.CREATED:
        return 'Resource created successfully';
      case HttpStatus.OK:
        if (method === 'GET') return 'Resource retrieved successfully';
        if (method === 'PUT' || method === 'PATCH')
          return 'Resource updated successfully';
        if (method === 'DELETE') return 'Resource deleted successfully';
        return 'Operation completed successfully';
      case HttpStatus.NO_CONTENT:
        return 'Operation completed successfully';
      default:
        return 'Operation completed successfully';
    }
  }
}
