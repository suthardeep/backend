import { Injectable, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthenticatedRequest } from '../interfaces/auth-request.interface';
import { MediaGroup, MediaGroupHelper } from '../enums/media-group.enum';
import { Vendor } from '../../../apps/vendor-service/src/entities/vendor.entity';
import { Customer } from '../../../apps/customer-service/src/entities/customer.entity';
import { AdminUser } from '../../../apps/admin-service/src/entities/admin-user.entity';
import { WarehouseUser } from '../../../apps/warehouse-service/src/entities/warehouse-user.entity';

export interface UserContext {
  entityId: string;
  entityType: 'vendor' | 'customer' | 'admin' | 'warehouse';
  ssoUserId: string | null;
  uploadedBy: string;
  authType: 'sso' | 'jwt';
  platform?: string;
}

@Injectable()
export class UserContextService {
  constructor(
    @InjectRepository(Vendor)
    private readonly vendorRepo: Repository<Vendor>,
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    @InjectRepository(AdminUser)
    private readonly adminRepo: Repository<AdminUser>,
    @InjectRepository(WarehouseUser)
    private readonly warehouseUserRepo: Repository<WarehouseUser>,
  ) {}

  async resolveUserContext(req: AuthenticatedRequest): Promise<UserContext> {
    if (!req.user) {
      throw new BadRequestException('User not authenticated');
    }

    const user = req.user;

    // Determine auth type based on token structure or guard used
    const authType = this.determineAuthType(req);

    if (authType === 'sso') {
      return this.resolveSsoUserContext(user);
    } else {
      return this.resolveJwtUserContext(user);
    }
  }

  private determineAuthType(req: AuthenticatedRequest): 'sso' | 'jwt' {
    // Use auth_source from unified JWT if available (new system)
    if (req.user?.auth_source) {
      return req.user.auth_source === 'sso' ? 'sso' : 'jwt';
    }

    // Fallback: Check if this is a Keycloak SSO token by looking for resource_access (backward compatibility)
    if (req.user?.resource_access) {
      return 'sso'; // Keycloak SSO token
    }

    return 'jwt'; // Local JWT
  }

  private extractUserTypeFromKeycloakToken(user: any): 'vendor' | 'customer' | null {
    // Check resource_access for aavak-retail roles
    const resourceAccess = user.resource_access?.['aavak-retail'];
    if (resourceAccess?.roles) {
      // Check for vendor role first
      if (resourceAccess.roles.includes('vendor')) {
        return 'vendor';
      }
      // Check for customer role
      if (resourceAccess.roles.includes('customer')) {
        return 'customer';
      }
    }

    return null; // Could not determine user type
  }

  private async checkVendorProfile(ssoUserId: string): Promise<UserContext | null> {
    try {
      const vendor = await this.vendorRepo.findOne({
        where: { keycloakUserId: ssoUserId }
      });

      if (vendor) {
        return {
          entityId: vendor.id,
          entityType: 'vendor',
          ssoUserId: ssoUserId,
          uploadedBy: vendor.id,
          authType: 'sso',
          platform: process.env.CURRENT_PLATFORM || 'aavak-retail'
        };
      }
    } catch (error) {
      console.error('Error checking vendor profile:', error);
      // If vendor not found or DB error, return null
      // Don't throw error here as we want to fallback to customer
    }

    return null; // No vendor profile found
  }

  private async resolveSsoUserContext(user: any): Promise<UserContext> {
    const ssoUserId = user.sub || user.id;

    if (!ssoUserId) {
      throw new BadRequestException('Invalid SSO user context - missing user ID');
    }

    // For Keycloak SSO users, check internal DB to determine actual user type
    // First check if they have a vendor profile
    const vendorContext = await this.checkVendorProfile(ssoUserId);
    if (vendorContext) {
      return vendorContext;
    }

    // If no vendor profile, treat as customer
    return this.resolveCustomerContext(ssoUserId);
  }

  private async resolveVendorContext(ssoUserId: string): Promise<UserContext> {
    try {
      const vendor = await this.vendorRepo.findOne({
        where: { keycloakUserId: ssoUserId }
      });

      if (!vendor) {
        throw new BadRequestException(`Vendor not found for SSO user: ${ssoUserId}`);
      }

      return {
        entityId: vendor.id,
        entityType: 'vendor',
        ssoUserId: ssoUserId,
        uploadedBy: vendor.id,
        authType: 'sso',
        platform: process.env.CURRENT_PLATFORM || 'aavak-retail'
      };
    } catch (error) {
      throw new BadRequestException(`Vendor not found for SSO user: ${ssoUserId}`);
    }
  }

  private async resolveCustomerContext(ssoUserId: string): Promise<UserContext> {
    try {
      const customer = await this.customerRepo.findOne({
        where: { keycloakUserId: ssoUserId }
      });

      if (!customer) {
        throw new BadRequestException(`Customer not found for SSO user: ${ssoUserId}`);
      }

      return {
        entityId: customer.id,
        entityType: 'customer',
        ssoUserId: ssoUserId,
        uploadedBy: customer.id,
        authType: 'sso',
        platform: process.env.CURRENT_PLATFORM || 'aavak-retail'
      };
    } catch (error) {
      throw new BadRequestException(`Customer not found for SSO user: ${ssoUserId}`);
    }
  }

  private async resolveJwtUserContext(user: any): Promise<UserContext> {
    const userId = user.sub || user.id || user.email;
    const userType = user.type; // Use type from unified JWT

    if (!userId) {
      throw new BadRequestException('Invalid JWT user context - missing user identifier');
    }

    // If JWT has type field, use it to determine which table to query (new unified system)
    if (userType) {
      if (userType === 'warehouse') {
        return this.resolveWarehouseUserContext(userId);
      } else if (userType === 'admin') {
        return this.resolveAdminUserContext(userId);
      } else if (userType === 'vendor') {
        // For vendor JWT tokens (vendor-staff), look up in vendor table
        return this.resolveVendorUserContext(userId);
      } else if (userType === 'customer') {
        return this.resolveCustomerJwtContext(userId);
      }
    }

    // Fallback for old JWT tokens without type field: assume admin
    return this.resolveAdminUserContext(userId);
  }

  private async resolveAdminUserContext(userId: string): Promise<UserContext> {
    try {
      let adminUser: AdminUser | null = null;

      // Try to find admin user by ID first (if userId looks like a UUID)
      if (userId.length === 36 && userId.includes('-')) {
        adminUser = await this.adminRepo.findOne({
          where: { id: userId }
        });
      }

      // If not found by ID, try by email
      if (!adminUser && userId.includes('@')) {
        adminUser = await this.adminRepo.findOne({
          where: { email: userId }
        });
      }

      if (!adminUser) {
        throw new BadRequestException(`Admin user not found for JWT user: ${userId}`);
      }

      return {
        entityId: adminUser.id,
        entityType: 'admin',
        ssoUserId: null,
        uploadedBy: adminUser.id,
        authType: 'jwt',
        platform: process.env.CURRENT_PLATFORM || 'aavak-retail'
      };
    } catch (error) {
      throw new BadRequestException(`Admin user not found for JWT user: ${userId}`);
    }
  }

  private async resolveWarehouseUserContext(userId: string): Promise<UserContext> {
    try {
      let warehouseUser: WarehouseUser | null = null;

      // Try to find warehouse user by ID first (if userId looks like a UUID)
      if (userId.length === 36 && userId.includes('-')) {
        warehouseUser = await this.warehouseUserRepo.findOne({
          where: { id: userId }
        });
      }

      // If not found by ID, try by email
      if (!warehouseUser && userId.includes('@')) {
        warehouseUser = await this.warehouseUserRepo.findOne({
          where: { email: userId }
        });
      }

      if (!warehouseUser) {
        throw new BadRequestException(`Warehouse user not found for JWT user: ${userId}`);
      }

      return {
        entityId: warehouseUser.id,
        entityType: 'warehouse',
        ssoUserId: null,
        uploadedBy: warehouseUser.id,
        authType: 'jwt',
        platform: process.env.CURRENT_PLATFORM || 'aavak-retail'
      };
    } catch (error) {
      throw new BadRequestException(`Warehouse user not found for JWT user: ${userId}`);
    }
  }

  private async resolveVendorUserContext(userId: string): Promise<UserContext> {
    try {
      const vendor = await this.vendorRepo.findOne({
        where: { id: userId }
      });

      if (!vendor) {
        throw new BadRequestException(`Vendor not found for JWT user: ${userId}`);
      }

      return {
        entityId: vendor.id,
        entityType: 'vendor',
        ssoUserId: null,
        uploadedBy: vendor.id,
        authType: 'jwt',
        platform: process.env.CURRENT_PLATFORM || 'aavak-retail'
      };
    } catch (error) {
      throw new BadRequestException(`Vendor not found for JWT user: ${userId}`);
    }
  }

  private async resolveCustomerJwtContext(userId: string): Promise<UserContext> {
    try {
      const customer = await this.customerRepo.findOne({
        where: { id: userId }
      });

      if (!customer) {
        throw new BadRequestException(`Customer not found for JWT user: ${userId}`);
      }

      return {
        entityId: customer.id,
        entityType: 'customer',
        ssoUserId: null,
        uploadedBy: customer.id,
        authType: 'jwt',
        platform: process.env.CURRENT_PLATFORM || 'aavak-retail'
      };
    } catch (error) {
      throw new BadRequestException(`Customer not found for JWT user: ${userId}`);
    }
  }

  /**
   * Validate if user can upload to the specified group
   */
  validateGroupPermission(userContext: UserContext, group: MediaGroup): void {
    const canUpload = MediaGroupHelper.canUserTypeUploadToGroup(userContext.entityType, group);

    if (!canUpload) {
      throw new ForbiddenException(
        `User type '${userContext.entityType}' is not allowed to upload to group '${group}'`
      );
    }
  }

  /**
   * Generate auto-metadata based on user context
   */
  generateAutoMetadata(userContext: UserContext, req: AuthenticatedRequest, customMetadata?: Record<string, any>): Record<string, any> {
    // Ensure customMetadata is an object and not a string
    let parsedCustomMetadata: Record<string, any> = {};

    if (customMetadata) {
      if (typeof customMetadata === 'string') {
        try {
          parsedCustomMetadata = JSON.parse(customMetadata);
        } catch {
          // If parsing fails, ignore the custom metadata to prevent issues
          console.warn('Failed to parse customMetadata as JSON:', customMetadata);
        }
      } else if (typeof customMetadata === 'object' && customMetadata !== null) {
        parsedCustomMetadata = customMetadata;
      }
    }

    const autoMetadata = {
      uploadTimestamp: Date.now(),
      uploaderType: userContext.entityType,
      authType: userContext.authType,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      sessionId: (req as any).sessionID || req.headers['x-session-id'] || 'unknown',
      ...parsedCustomMetadata // User-provided metadata overrides auto-generated
    };

    return autoMetadata;
  }
}