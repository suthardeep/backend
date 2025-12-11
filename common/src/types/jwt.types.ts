/**
 * Unified JWT Payload - Works for both Local (HS256) and SSO (RS256) authentication
 * This is the single source of truth for JWT token structure
 */
export interface JwtPayload {
  // Core identity (works for both SSO + Local)
  sub: string;                    // User ID (Keycloak ID or local DB ID)
  email?: string;                 // Optional: Not available for phone OTP (SSO) users

  // Unified role system (4 types only)
  type: 'admin' | 'warehouse' | 'vendor' | 'customer';
  role: 'super_admin' | 'admin' | 'warehouse_manager' | 'vendor_owner' | 'vendor_staff' | 'customer';

  // Source tracking - know which auth succeeded
  auth_source: 'local' | 'sso';

  // Context IDs (optional based on type)
  warehouseId?: string;
  vendorId?: string;

  // Permissions for RBAC
  permissions?: string[];

  // Standard JWT fields
  iat: number;
  exp: number;
  iss: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}
