import { DataSource } from 'typeorm';
import { Permission } from '../entities/permission.entity';
import { generatePermissions } from '../../../../common/src/config/permissions.config';
import { PermissionAction } from '../../../../common/src/enums';

export async function seedPermissions(dataSource: DataSource) {
  const permRepo = dataSource.getRepository(Permission);

  const generated = generatePermissions(true);

  for (const p of generated) {
    // Check if permission exists by unique name
    const existing = await permRepo.findOne({
      where: { name: p.name },
    });

    const actionKey = p.action.toUpperCase() as keyof typeof PermissionAction;

    if (existing) {
      // Update existing entry
      existing.module = p.module;
      existing.action = PermissionAction[actionKey];
      existing.frontendRoute = p.frontend_route;

      await permRepo.save(existing);

      console.log(`Updated permission: ${p.name}`);
    } else {
      // Insert new entry
      const newPerm = permRepo.create({
        name: p.name,
        module: p.module,
        action: PermissionAction[actionKey],
        frontendRoute: p.frontend_route,
      });

      await permRepo.save(newPerm);

      console.log(`Inserted new permission: ${p.name}`);
    }
  }

  console.log('✔ Permission seeding (upsert mode) complete.');
}
