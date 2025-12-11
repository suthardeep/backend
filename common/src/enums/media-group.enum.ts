export enum MediaGroup {
  // Phase 1: Vendor Documents Only
  VENDOR_DOCUMENTS = 'vendor-documents',

  // Future Phase 2: Additional Groups
  // VENDOR_PROFILES = 'vendor-profiles',
  // PRODUCT_IMAGES = 'product-images',
  // CUSTOMER_UPLOADS = 'customer-uploads',
  // ADMIN_CONTENT = 'admin-content'
}

export class MediaGroupHelper {
  /**
   * Generate structured S3 path based on group and user context
   */
  static generateS3Path(
    group: MediaGroup,
    userEntityId: string,
    fileName: string
  ): string {
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 10);
    const sanitizedName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
    const finalFileName = `${timestamp}_${randomId}_${sanitizedName}`;

    switch (group) {
      case MediaGroup.VENDOR_DOCUMENTS:
        return `vendors/vendor-documents/${userEntityId}/documents/${finalFileName}`;

      // Future implementations:
      // case MediaGroup.VENDOR_PROFILES:
      //   return `vendors/vendor-profiles/${userEntityId}/${finalFileName}`;
      // case MediaGroup.PRODUCT_IMAGES:
      //   return `products/${userEntityId}/images/${finalFileName}`;
      // case MediaGroup.CUSTOMER_UPLOADS:
      //   return `customers/${userEntityId}/uploads/${finalFileName}`;
      // case MediaGroup.ADMIN_CONTENT:
      //   return `admin/content/${finalFileName}`;

      default:
        throw new Error(`Unsupported media group: ${group}`);
    }
  }

  /**
   * Get allowed groups for a specific user type
   */
  static getAllowedGroupsForUserType(userType: 'vendor' | 'customer' | 'admin' | 'warehouse'): MediaGroup[] {
    switch (userType) {
      case 'vendor':
        return [MediaGroup.VENDOR_DOCUMENTS];

      case 'customer':
        // Allow customers to upload vendor documents (for vendor onboarding)
        return [MediaGroup.VENDOR_DOCUMENTS];

      case 'admin':
        // Admins can upload to any group
        return [MediaGroup.VENDOR_DOCUMENTS];

      case 'warehouse':
        // Warehouse users can upload to vendor documents (for inventory management, quality checks, etc.)
        return [MediaGroup.VENDOR_DOCUMENTS];

      default:
        return [];
    }
  }

  /**
   * Validate if a user type can upload to a specific group
   */
  static canUserTypeUploadToGroup(userType: 'vendor' | 'customer' | 'admin' | 'warehouse', group: MediaGroup): boolean {
    const allowedGroups = this.getAllowedGroupsForUserType(userType);
    return allowedGroups.includes(group);
  }

  /**
   * Get human-readable description for a group
   */
  static getGroupDescription(group: MediaGroup): string {
    switch (group) {
      case MediaGroup.VENDOR_DOCUMENTS:
        return 'Vendor onboarding and verification documents';

      default:
        return 'Unknown group';
    }
  }
}