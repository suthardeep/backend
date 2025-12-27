import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WarehousePermission } from '../entities/warehouse-permission.entity';
import { ModulePermissionResponseDto } from '../dto/warehouse-role-response.dto';
import { PermissionAction } from '../../../../common/src/enums';

@Injectable()
export class WarehousePermissionService {
  constructor(
    @InjectRepository(WarehousePermission)
    private permRepo: Repository<WarehousePermission>,
  ) {}

  // Get all permissions grouped by module
  async getAllPermissionsGroupedByModule(): Promise<
    ModulePermissionResponseDto[]
  > {
    const permissions = await this.permRepo.find({
      order: { module: 'ASC', action: 'ASC' },
    });

    // Group by module
    const moduleMap = new Map<string, ModulePermissionResponseDto>();

    for (const perm of permissions) {
      if (!moduleMap.has(perm.module)) {
        moduleMap.set(perm.module, {
          module: perm.module,
          view: false,
          add: false,
          edit: false,
          delete: false,
        });
      }

      const modulePerms = moduleMap.get(perm.module)!;

      switch (perm.action) {
        case PermissionAction.VIEW:
          modulePerms.view = true;
          break;
        case PermissionAction.ADD:
          modulePerms.add = true;
          break;
        case PermissionAction.EDIT:
          modulePerms.edit = true;
          break;
        case PermissionAction.DELETE:
          modulePerms.delete = true;
          break;
      }
    }

    return Array.from(moduleMap.values());
  }

  // Get all permissions (raw list)
  async getAllPermissions(): Promise<WarehousePermission[]> {
    return await this.permRepo.find({
      order: { module: 'ASC', action: 'ASC' },
    });
  }
}
