import { DataSource } from 'typeorm';
import { WarehousePermission } from '../entities/warehouse-permission.entity';
import { generateWarehousePermissions } from '../../../../common/src/config/warehouse-permissions.config';
import { PermissionAction } from '../../../../common/src/enums';

export async function seedWarehousePermissions(dataSource: DataSource) {
  const permRepo = dataSource.getRepository(WarehousePermission);

  const generated = generateWarehousePermissions();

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

      console.log(`Updated warehouse permission: ${p.name}`);
    } else {
      // Insert new entry
      const newPerm = permRepo.create({
        name: p.name,
        module: p.module,
        action: PermissionAction[actionKey],
        frontendRoute: p.frontend_route,
      });

      await permRepo.save(newPerm);

      console.log(`Inserted new warehouse permission: ${p.name}`);
    }
  }

  console.log('✔ Warehouse permission seeding (upsert mode) complete.');
}
