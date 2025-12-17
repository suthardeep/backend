import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import {
    BadRequestException,
    InternalServerErrorException,
    NotFoundException,
} from '@nestjs/common';

/**
 * Base HTTP client for cross-service communication
 * Provides common HTTP methods with error handling
 * Easy to migrate to message queue later
 */
@Injectable()
export abstract class BaseClient {
    protected abstract readonly serviceName: string;
    protected abstract readonly baseUrl: string;

    constructor(
        protected readonly httpService: HttpService,
        protected readonly configService: ConfigService,
    ) { }

    /**
     * GET request
     */
    protected async get<T>(path: string, params?: any): Promise<T> {
        try {
            const url = `${this.baseUrl}${path}`;
            const response = await firstValueFrom(
                this.httpService.get<T>(url, { params }),
            );
            return response.data;
        } catch (error) {
            this.handleError(error, 'GET', path);
        }
    }

    /**
     * POST request
     */
    protected async post<T>(path: string, data: any): Promise<T> {
        try {
            const url = `${this.baseUrl}${path}`;
            const response = await firstValueFrom(
                this.httpService.post<T>(url, data),
            );
            return response.data;
        } catch (error) {
            this.handleError(error, 'POST', path);
        }
    }

    /**
     * PATCH request
     */
    protected async patch<T>(path: string, data: any): Promise<T> {
        try {
            const url = `${this.baseUrl}${path}`;
            const response = await firstValueFrom(
                this.httpService.patch<T>(url, data),
            );
            return response.data;
        } catch (error) {
            this.handleError(error, 'PATCH', path);
        }
    }

    /**
     * DELETE request
     */
    protected async delete<T>(path: string): Promise<T> {
        try {
            const url = `${this.baseUrl}${path}`;
            const response = await firstValueFrom(this.httpService.delete<T>(url));
            return response.data;
        } catch (error) {
            this.handleError(error, 'DELETE', path);
        }
    }

    /**
     * Handle HTTP errors and convert to NestJS exceptions
     */
    private handleError(error: any, method: string, path: string): never {
        const axiosError = error as AxiosError;

        // Log error for debugging
        console.error(
            `[${this.serviceName}Client] ${method} ${path} failed:`,
            axiosError.response?.data || axiosError.message,
        );

        // Convert to appropriate NestJS exception
        if (axiosError.response) {
            const status = axiosError.response.status;
            const message =
                (axiosError.response.data as any)?.message ||
                axiosError.message ||
                'Service communication failed';

            if (status === 404) {
                throw new NotFoundException(message);
            } else if (status === 400) {
                throw new BadRequestException(message);
            } else {
                throw new InternalServerErrorException(
                    `${this.serviceName} service error: ${message}`,
                );
            }
        }

        // Network or other errors
        throw new InternalServerErrorException(
            `Failed to communicate with ${this.serviceName} service: ${axiosError.message}`,
        );
    }
}
