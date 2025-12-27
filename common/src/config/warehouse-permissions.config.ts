// File: common/src/config/warehouse-permissions.config.ts


export const WAREHOUSE_ROUTES = [
    { path: '/warehouse/dashboard', module: 'dashboard', label: 'Dashboard' },
    { path: '/warehouse/inventory', module: 'inventory', label: 'Inventory' },
    { path: '/warehouse/orders', module: 'orders', label: 'Orders' },
    { path: '/warehouse/alerts', module: 'alerts', label: 'Alerts' },
    { path: '/warehouse/vendors', module: 'vendors', label: 'Vendors' },
    { path: '/warehouse/delivery-staff', module: 'deliverystaff', label: 'Delivery Staff' },
    { path: '/warehouse/payments-transactions', module: 'paymentstransactions', label: 'Payments & Transactions' },
    { path: '/warehouse/shipments', module: 'shipments', label: 'Shipments' },
    { path: '/warehouse/sub-admins', module: 'subadmins', label: 'Sub Admins' },
];

export const PERMISSION_ACTIONS = ['VIEW', 'ADD', 'EDIT', 'DELETE'] as const;
export type PermissionAction = typeof PERMISSION_ACTIONS[number];

export type FrontendRoute = {
    path: string;
    module: string;
    label: string;
};

export type WarehousePermissionSeed = {
    id: string;
    name: string; // warehouse.{module}.{action}
    module: string;
    action: PermissionAction;
    frontend_route: string;
};

/**
 * Generate warehouse permissions (9 modules × 4 actions = 36 permissions).
 * Use this at build/seed time. IDs are empty - TypeORM will generate UUIDs.
 */
export function generateWarehousePermissions(): WarehousePermissionSeed[] {
    return WAREHOUSE_ROUTES.flatMap((r) => {
        return PERMISSION_ACTIONS.map((action) => ({
            id: '',
            name: `warehouse.${r.module}.${action.toLowerCase()}`,
            module: r.module,
            action: action as PermissionAction,
            frontend_route: r.path,
        }));
    });
}

/**
 * Convenience constant (IDs intentionally empty — TypeORM will generate UUIDs during entity creation)
 */
export const WAREHOUSE_PERMISSIONS = generateWarehousePermissions();

export default {
    WAREHOUSE_ROUTES,
    WAREHOUSE_PERMISSIONS,
    generateWarehousePermissions,
};
