import { DataSource } from 'typeorm';
import { WarehouseRole } from '../entities/warehouse-role.entity';
import { WarehouseRolePermission } from '../entities/warehouse-role-permission.entity';
import { WarehousePermission } from '../entities/warehouse-permission.entity';

export async function seedWarehouseSuperAdminRole(dataSource: DataSource) {
  const roleRepo = dataSource.getRepository(WarehouseRole);
  const rolePermRepo = dataSource.getRepository(WarehouseRolePermission);
  const permRepo = dataSource.getRepository(WarehousePermission);

  const roleName = 'Warehouse Super Admin';

  // Check if role already exists
  let superAdminRole = await roleRepo.findOne({
    where: { name: roleName },
  });

  if (!superAdminRole) {
    // Create the super admin role
    superAdminRole = roleRepo.create({
      name: roleName,
      // createdByWarehouseUserId left undefined for system-created role
    });
    await roleRepo.save(superAdminRole);
    console.log(`Created warehouse role: ${roleName}`);
  } else {
    console.log(`Warehouse role already exists: ${roleName}`);
  }

  // Get all warehouse permissions
  const allPermissions = await permRepo.find();

  if (allPermissions.length === 0) {
    console.warn(
      '⚠ No warehouse permissions found. Please run seed-warehouse-permissions first.',
    );
    return;
  }

  // Clear existing role permissions
  await rolePermRepo.delete({ roleId: superAdminRole.id });

  // Assign all permissions to super admin role
  const rolePermissions = allPermissions.map((perm) =>
    rolePermRepo.create({
      roleId: superAdminRole.id,
      permissionId: perm.id,
    }),
  );

  await rolePermRepo.save(rolePermissions);

  console.log(
    `✔ Assigned ${allPermissions.length} permissions to ${roleName} role.`,
  );
}
