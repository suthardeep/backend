/**
 * @deprecated This file is DEPRECATED and should not be used.
 *
 * RBAC Simplification (2024-12):
 * - Permissions are NO LONGER stored in JWT tokens
 * - Permissions are loaded from the profile API based on user's custom role
 * - JWT only contains: { type, role, sub, email }
 *   - type: admin | warehouse | vendor | customer
 *   - role: super_admin | sub_admin | admin_staff | warehouse_user | warehouse_manager | etc.
 *
 * For admin users:
 *   - Permissions are stored in database (roles, permissions, role_permissions tables)
 *   - Loaded via profile API endpoint
 *
 * This file will be removed in a future release.
 */

import { Permission } from '../enums/permissions.enum';

export const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  // DEPRECATED: Do not use this mapping
  super_admin: [...Object.values(Permission)],
  admin: [],
  warehouse_manager: [],
  vendor_owner: [],
  vendor_staff: [],
  customer: [],
};
