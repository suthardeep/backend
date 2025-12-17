import {
  Injectable,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { AuthenticatedRequest } from '../interfaces/auth-request.interface';
import { MediaGroup, MediaGroupHelper } from '../enums/media-group.enum';
import { JwtPayload } from '../types/jwt.types';

export interface UserContext {
  entityId: string;
  entityType: 'vendor' | 'customer' | 'admin' | 'warehouse';
  ssoUserId: string | null;
  uploadedBy: string;
  authType: 'sso' | 'jwt';
  platform?: string;
  vendorId?: string; // For vendor users
  warehouseId?: string; // For warehouse users
  role?: string; // User role from JWT
}

/**
 * UserContextService - Completely independent, no cross-service dependencies
 * 
 * This service resolves user context ONLY from JWT payload data.
 * No database queries, no entity imports, no HTTP calls.
 * 
 * Key principle: JWT contains ALL information needed for user context.
 */
@Injectable()
export class UserContextService {
  constructor() {
    // No dependencies - completely standalone!
  }

  /**
   * Resolve user context from authenticated request
   * Works entirely from JWT payload - no DB queries!
   */
  async resolveUserContext(req: AuthenticatedRequest): Promise<UserContext> {
    if (!req.user) {
      throw new BadRequestException('User not authenticated');
    }

    const user = req.user as unknown as JwtPayload;

    // Validate required fields
    if (!user.sub || !user.type) {
      throw new BadRequestException(
        'Invalid JWT: missing required fields (sub, type)',
      );
    }

    // Determine auth type from JWT
    const authType = user.auth_source === 'sso' ? 'sso' : 'jwt';

    // Build user context directly from JWT payload
    const context: UserContext = {
      entityId: user.sub, // JWT.sub IS the user ID (vendor.id, customer.id, etc.)
      entityType: user.type,
      ssoUserId: authType === 'sso' ? user.sub : null,
      uploadedBy: user.sub,
      authType,
      platform: process.env.CURRENT_PLATFORM || 'aavak-retail',
      role: user.role,
    };

    // Add type-specific context
    if (user.type === 'vendor' && user.vendorId) {
      context.vendorId = user.vendorId;
    }

    if (user.type === 'warehouse' && user.warehouseId) {
      context.warehouseId = user.warehouseId;
    }

    return context;
  }

  /**
   * Validate if user can upload to the specified group
   */
  validateGroupPermission(userContext: UserContext, group: MediaGroup): void {
    const canUpload = MediaGroupHelper.canUserTypeUploadToGroup(
      userContext.entityType,
      group,
    );

    if (!canUpload) {
      throw new ForbiddenException(
        `User type '${userContext.entityType}' is not allowed to upload to group '${group}'`,
      );
    }
  }

  /**
   * Generate auto-metadata based on user context
   */
  generateAutoMetadata(
    userContext: UserContext,
    req: AuthenticatedRequest,
    customMetadata?: Record<string, any>,
  ): Record<string, any> {
    // Ensure customMetadata is an object and not a string
    let parsedCustomMetadata: Record<string, any> = {};

    if (customMetadata) {
      if (typeof customMetadata === 'string') {
        try {
          parsedCustomMetadata = JSON.parse(customMetadata);
        } catch {
          // If parsing fails, ignore the custom metadata to prevent issues
          console.warn(
            'Failed to parse customMetadata as JSON:',
            customMetadata,
          );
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
      sessionId:
        (req as any).sessionID || req.headers['x-session-id'] || 'unknown',
      ...parsedCustomMetadata, // User-provided metadata overrides auto-generated
    };

    return autoMetadata;
  }
}
