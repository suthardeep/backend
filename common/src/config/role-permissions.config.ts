import { Permission } from '../enums/permissions.enum';

export const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  super_admin: [
    // Super admin has ALL permissions
    ...Object.values(Permission),
  ],

  admin: [
    Permission.ADMIN_MANAGE_VENDORS,
    Permission.ADMIN_APPROVE_VENDOR,
    Permission.ADMIN_REJECT_VENDOR,
    Permission.ADMIN_VIEW_ANALYTICS,
    Permission.ADMIN_MANAGE_CATEGORIES,
  ],

  warehouse_manager: [
    Permission.WAREHOUSE_MANAGE_INVENTORY,
    Permission.WAREHOUSE_PROCESS_ORDERS,
    Permission.WAREHOUSE_MANAGE_STAFF,
  ],

  vendor_owner: [
    Permission.VENDOR_MANAGE_PROFILE,
    Permission.VENDOR_MANAGE_PRODUCTS,
    Permission.VENDOR_VIEW_ORDERS,
    Permission.VENDOR_MANAGE_STAFF,
    Permission.VENDOR_UPLOAD_DOCUMENTS,
  ],

  vendor_staff: [
    Permission.VENDOR_VIEW_ORDERS,
    Permission.VENDOR_MANAGE_PRODUCTS,
  ],

  customer: [
    Permission.CUSTOMER_PLACE_ORDER,
    Permission.CUSTOMER_VIEW_ORDERS,
    Permission.CUSTOMER_MANAGE_PROFILE,
  ],
};
