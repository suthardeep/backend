import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Permission } from '../entities/permission.entity';

@Injectable()
export class PermissionService {
  constructor(
    @InjectRepository(Permission)
    private permRepo: Repository<Permission>,
  ) {}

  // Return all permissions
  async findAll() {
    return this.permRepo.find({
      order: { module: 'ASC', action: 'ASC' },
    });
  }

  // Get all permissions for one module
  async findByModule(module: string) {
    return this.permRepo.find({
      where: { module },
      order: { action: 'ASC' },
    });
  }

  // Group permissions by module for frontend UI
  async getGroupedByModule(): Promise<
    Array<{
      module: string;
      label: string;
      route: string | null;
      permissions: Permission[];
    }>
  > {
    const permissions = await this.findAll();

    const grouped: Record<
      string,
      {
        module: string;
        label: string;
        route: string | null;
        permissions: Permission[];
      }
    > = {};

    for (const perm of permissions) {
      if (!grouped[perm.module]) {
        grouped[perm.module] = {
          module: perm.module,
          label: this.formatLabel(perm.module),
          route: perm.frontendRoute,
          permissions: [],
        };
      }
      grouped[perm.module].permissions.push(perm);
    }

    return Object.values(grouped);
  }

  private formatLabel(module: string) {
    return module
      .split('_')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
}
