// File: common/src/config/permissions.config.ts


export const ADMIN_ROUTES = [
  { path: '/admin/dashboard', module: 'dashboard', label: 'Dashboard' },
  { path: '/admin/orders', module: 'orders', label: 'Orders' },
  { path: '/admin/customers', module: 'customers', label: 'Customers' },
  { path: '/admin/vendors', module: 'vendors', label: 'Vendors' },
  { path: '/admin/products', module: 'products', label: 'Products' },
  { path: '/admin/warehouse', module: 'warehouse', label: 'Warehouse' },
  { path: '/admin/categories', module: 'categories', label: 'Categories' },
  { path: '/admin/ugc-campaigns', module: 'ugc_campaigns', label: 'UGC Campaigns' },
  { path: '/admin/aavak-coins', module: 'aavak_coins', label: 'Aavak Coins' },
  { path: '/admin/discounts-offers', module: 'discount_offers', label: 'Discount & Offers' },
  { path: '/admin/promote-products', module: 'promote_products', label: 'Promote Products' },
  { path: '/admin/reports-analytics', module: 'reports_analytics', label: 'Reports & Analytics' },
  { path: '/admin/alerts-requests', module: 'alerts_requests', label: 'Alerts & Requests' },
  { path: '/admin/sub-admins', module: 'sub_admin', label: 'Sub Admin Management' },
  { path: '/admin/cms', module: 'cms', label: 'CMS' },
  { path: '/admin/banners', module: 'banners', label: 'Banners' },
];

export const PERMISSION_ACTIONS = ['VIEW', 'ADD', 'EDIT', 'DELETE'] as const;
export type PermissionAction = typeof PERMISSION_ACTIONS[number];

export type FrontendRoute = {
  path: string;
  module: string;
  label: string;
};

export type PermissionSeed = {
  id: string;
  name: string; // admin.{module}.{action}
  module: string;
  action: PermissionAction;
  frontend_route: string;
};

/**
 * Generate the 64 permissions (16 modules × 4 actions).
 * Use this at build/seed time. IDs are empty - TypeORM will generate UUIDs.
 */
export function generatePermissions(): PermissionSeed[] {
  return ADMIN_ROUTES.flatMap((r) => {
    return PERMISSION_ACTIONS.map((action) => ({
      id: '',
      name: `admin.${r.module}.${action.toLowerCase()}`,
      module: r.module,
      action: action as PermissionAction,
      frontend_route: r.path,
    }));
  });
}

/**
 * Convenience constant (IDs intentionally empty — TypeORM will generate UUIDs during entity creation)
 */
export const PERMISSIONS = generatePermissions();

export default {
  ADMIN_ROUTES,
  PERMISSIONS,
  generatePermissions,
};
