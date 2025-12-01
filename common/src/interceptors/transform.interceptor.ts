import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Request, Response } from 'express';

export interface ApiResponseDto<T> {
  statusCode: number;
  message: string;
  data: T;
}

@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, ApiResponseDto<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponseDto<T>> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();

    return next.handle().pipe(
      map((data) => {
        const statusCode = response.statusCode;
        let message = 'Operation completed successfully';
        let responseData = data;

        // If data has a message property, extract it
        if (data && typeof data === 'object' && 'message' in data) {
          message = data.message;
          // Create a copy without the message property
          const { message: _, ...rest } = data;
          responseData = rest;
        }

        // Generate default messages based on HTTP status
        if (!('message' in (data || {}))) {
          if (statusCode === 201) {
            message = 'Resource created successfully';
          } else if (statusCode === 200 || statusCode === 202) {
            if (request.method === 'GET') {
              message = 'Resource retrieved successfully';
            } else if (request.method === 'PATCH') {
              message = 'Resource updated successfully';
            } else if (request.method === 'DELETE') {
              message = 'Resource deleted successfully';
            } else {
              message = 'Operation completed successfully';
            }
          }
        }

        return {
          statusCode,
          message,
          data: responseData,
        };
      }),
    );
  }
}
