import { DataSource } from 'typeorm';
import { Role } from '../entities/role.entity';
import { RolePermission } from '../entities/role-permission.entity';
import { Permission } from '../entities/permission.entity';
import { v4 as uuid } from 'uuid';

export async function seedSuperAdminRole(dataSource: DataSource) {
  const roleRepo = dataSource.getRepository(Role);
  const rolePermRepo = dataSource.getRepository(RolePermission);
  const permRepo = dataSource.getRepository(Permission);

  // Check if role exists
  let role = await roleRepo.findOne({ where: { name: 'Super Admin' } });

  if (!role) {
    role = roleRepo.create({
      id: uuid(),
      name: 'Super Admin',
    });
    await roleRepo.save(role);
    console.log('Inserted Super Admin role');
  } else {
    console.log('Super Admin role already exists');
  }

  // Assign ALL permissions fresh
  const allPerms = await permRepo.find();
  await rolePermRepo.delete({ roleId: role.id });

  const newAssignments = allPerms.map((perm) =>
    rolePermRepo.create({
      id: uuid(),
      roleId: role.id,
      permissionId: perm.id,
    }),
  );

  await rolePermRepo.save(newAssignments);

  console.log('Super Admin role synced with all permissions');
}
