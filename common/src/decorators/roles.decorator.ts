import { SetMetadata } from '@nestjs/common';

/**
 * Decorator to specify allowed user types for an endpoint
 * @param roles - Array of allowed user types
 * @example @Roles('vendor', 'admin')
 */
export const Roles = (...roles: Array<'admin' | 'warehouse' | 'vendor' | 'customer'>) =>
    SetMetadata('roles', roles);
