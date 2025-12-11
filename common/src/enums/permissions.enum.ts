export enum Permission {
  // Admin Permissions
  ADMIN_CREATE_USER = 'admin.create_user',
  ADMIN_DELETE_USER = 'admin.delete_user',
  ADMIN_MANAGE_VENDORS = 'admin.manage_vendors',
  ADMIN_APPROVE_VENDOR = 'admin.approve_vendor',
  ADMIN_REJECT_VENDOR = 'admin.reject_vendor',
  ADMIN_VIEW_ANALYTICS = 'admin.view_analytics',
  ADMIN_MANAGE_CATEGORIES = 'admin.manage_categories',

  // Vendor Permissions
  VENDOR_MANAGE_PROFILE = 'vendor.manage_profile',
  VENDOR_MANAGE_PRODUCTS = 'vendor.manage_products',
  VENDOR_VIEW_ORDERS = 'vendor.view_orders',
  VENDOR_MANAGE_STAFF = 'vendor.manage_staff',
  VENDOR_UPLOAD_DOCUMENTS = 'vendor.upload_documents',

  // Warehouse Permissions
  WAREHOUSE_MANAGE_INVENTORY = 'warehouse.manage_inventory',
  WAREHOUSE_PROCESS_ORDERS = 'warehouse.process_orders',
  WAREHOUSE_MANAGE_STAFF = 'warehouse.manage_staff',

  // Customer Permissions
  CUSTOMER_PLACE_ORDER = 'customer.place_order',
  CUSTOMER_VIEW_ORDERS = 'customer.view_orders',
  CUSTOMER_MANAGE_PROFILE = 'customer.manage_profile',
}
