import { Injectable } from '@nestjs/common';
import { VendorClient } from '../../../../common/src/clients';
import type {
  VendorSearchDto,
  VerifyVendorDto,
  RejectVendorDto,
} from '../../../../common/src/clients/vendor.client';

/**
 * Admin service for vendor management
 * Uses VendorClient for cross-service communication
 */
@Injectable()
export class VendorAdminService {
  constructor(private readonly vendorClient: VendorClient) {}

  /**
   * Get vendor profile by ID
   */
  async getVendorProfile(vendorId: string) {
    return this.vendorClient.getVendorProfile(vendorId);
  }

  /**
   * List vendors with search and filters
   */
  async listVendors(query: VendorSearchDto) {
    return this.vendorClient.listVendors(query);
  }

  /**
   * Verify vendor
   */
  async verifyVendor(vendorId: string, adminId: string, notes: string) {
    const dto: VerifyVendorDto = {
      adminNotes: notes,
      verifiedBy: adminId,
    };
    return this.vendorClient.verifyVendor(vendorId, dto);
  }

  /**
   * Reject vendor
   */
  async rejectVendor(
    vendorId: string,
    adminId: string,
    reason: string,
    rejectedFields?: string[],
  ) {
    const dto: RejectVendorDto = {
      rejectionReason: reason,
      rejectedFields,
      rejectedBy: adminId,
    };
    return this.vendorClient.rejectVendor(vendorId, dto);
  }
}
