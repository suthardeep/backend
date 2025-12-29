import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';

/**
 * Vendor RPC Service
 *
 * Responsibility: Handle all RabbitMQ RPC calls to vendor service
 * Extracted from: product.service.ts (vendor RPC calls scattered throughout)
 */

export interface VendorInfo {
  id: string;
  businessName: string;
}

@Injectable()
export class VendorRpcService {
  constructor(
    @Inject('VENDOR_SERVICE')
    private readonly vendorClient: ClientProxy,
  ) {}

  /**
   * Fetch vendor business names by IDs via RabbitMQ RPC
   * Returns a Map for efficient lookups: vendorId -> businessName
   *
   * Extracted from: product.service.ts:1111-1125 (listProductsForAdmin)
   */
  async getVendorsByIds(vendorIds: string[]): Promise<Map<string, string>> {
    if (!vendorIds || vendorIds.length === 0) {
      return new Map();
    }

    // Remove duplicates
    const uniqueIds = [...new Set(vendorIds)];

    try {
      const vendors = await firstValueFrom(
        this.vendorClient
          .send<VendorInfo[]>('get-vendors-by-ids', { ids: uniqueIds })
          .pipe(timeout(5000)),
      );

      // Convert to Map for efficient lookups
      return new Map(vendors.map((v) => [v.id, v.businessName]));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error(
        '❌ VendorRpcService: Failed to fetch vendor names via RPC:',
        message,
      );
      // Return empty map on failure (graceful degradation)
      return new Map();
    }
  }

  /**
   * Get single vendor business name by ID
   * Returns null if vendor not found or RPC fails
   */
  async getVendorBusinessName(vendorId: string): Promise<string | null> {
    if (!vendorId) {
      return null;
    }

    const vendorMap = await this.getVendorsByIds([vendorId]);
    return vendorMap.get(vendorId) || null;
  }

  /**
   * Validate if vendor exists
   * Returns true if vendor exists, false otherwise
   */
  async validateVendorExists(vendorId: string): Promise<boolean> {
    if (!vendorId) {
      return false;
    }

    const vendorMap = await this.getVendorsByIds([vendorId]);
    return vendorMap.has(vendorId);
  }
}
