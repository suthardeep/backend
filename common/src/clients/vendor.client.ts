import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { BaseClient } from './base.client';

/**
 * DTOs for vendor operations
 */
export interface VendorSearchDto {
    search?: string;
    status?: string;
    verificationStatus?: string;
    page?: number;
    pageSize?: number;
}

export interface VerifyVendorDto {
    adminNotes: string;
    verifiedBy: string;
}

export interface RejectVendorDto {
    rejectionReason: string;
    rejectedFields?: string[];
    rejectedBy: string;
}

/**
 * Vendor service client for cross-service communication
 * Used by admin service to interact with vendor service
 */
@Injectable()
export class VendorClient extends BaseClient {
    protected readonly serviceName = 'Vendor';
    protected readonly baseUrl: string;

    constructor(httpService: HttpService, configService: ConfigService) {
        super(httpService, configService);
        this.baseUrl =
            configService.get<string>('VENDOR_SERVICE_URL') ||
            'http://localhost:3002';
    }

    /**
     * Get vendor profile by ID
     */
    async getVendorProfile(vendorId: string): Promise<any> {
        return this.get(`/internal/vendors/${vendorId}`);
    }

    /**
     * List vendors with search and filters
     */
    async listVendors(query: VendorSearchDto): Promise<any> {
        return this.get('/internal/vendors', query);
    }

    /**
     * Verify vendor
     */
    async verifyVendor(vendorId: string, dto: VerifyVendorDto): Promise<any> {
        return this.patch(`/internal/vendors/${vendorId}/verify`, dto);
    }

    /**
     * Reject vendor
     */
    async rejectVendor(vendorId: string, dto: RejectVendorDto): Promise<any> {
        return this.patch(`/internal/vendors/${vendorId}/reject`, dto);
    }
}
