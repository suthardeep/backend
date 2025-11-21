import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  HttpStatus,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiResponseDto } from '../dto/api-response.dto';

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiResponseDto<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiResponseDto<T>> {
    return next.handle().pipe(
      map((data) => {
        const response = context.switchToHttp().getResponse();
        const statusCode = response.statusCode || HttpStatus.OK;

        // If data is already in the correct format, return it as is
        if (data && typeof data === 'object' && 'statusCode' in data && 'data' in data && 'message' in data) {
          return data;
        }

        // Transform legacy response formats
        if (data && typeof data === 'object' && 'success' in data) {
          return new ApiResponseDto(
            statusCode,
            data.data || data,
            data.message || 'Operation completed successfully'
          );
        }

        // Default transformation for raw data
        return new ApiResponseDto(
          statusCode,
          data,
          this.getDefaultMessage(statusCode, context)
        );
      })
    );
  }

  private getDefaultMessage(statusCode: number, context: ExecutionContext): string {
    const method = context.switchToHttp().getRequest().method;

    switch (statusCode) {
      case HttpStatus.CREATED:
        return 'Resource created successfully';
      case HttpStatus.OK:
        if (method === 'GET') return 'Resource retrieved successfully';
        if (method === 'PUT' || method === 'PATCH') return 'Resource updated successfully';
        if (method === 'DELETE') return 'Resource deleted successfully';
        return 'Operation completed successfully';
      case HttpStatus.NO_CONTENT:
        return 'Operation completed successfully';
      default:
        return 'Operation completed successfully';
    }
  }
}