import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Role } from '../entities/role.entity';
import { RolePermission } from '../entities/role-permission.entity';
import { Permission } from '../entities/permission.entity';
import { AdminUser } from '../entities/admin-user.entity';
import { PermissionAction } from '../../../../common/src/enums';
import { ModulePermissionDto } from '../dto/role.dto';
import {
  RoleListItemDto,
  RoleDetailDto,
  ModulePermissionResponseDto,
} from '../dto/role-response.dto';

@Injectable()
export class RoleService {
  constructor(
    @InjectRepository(Role)
    private roleRepo: Repository<Role>,

    @InjectRepository(RolePermission)
    private rolePermRepo: Repository<RolePermission>,

    @InjectRepository(Permission)
    private permRepo: Repository<Permission>,

    @InjectRepository(AdminUser)
    private adminRepo: Repository<AdminUser>,
  ) {}

  // Create a new role
  async createRole(
    name: string,
    modulePermissions: ModulePermissionDto[] | undefined,
    createdBy: string,
  ): Promise<RoleDetailDto> {
    const exists = await this.roleRepo.findOne({ where: { name } });
    if (exists) throw new ConflictException('Role name already exists');

    // Map module permissions to permission IDs
    let permissionIds: string[] = [];
    if (modulePermissions?.length) {
      permissionIds = await this.mapModulePermissionsToIds(modulePermissions);
    }

    // Create role
    const role = this.roleRepo.create({ name, createdBy });
    await this.roleRepo.save(role);

    // Assign permissions if any
    if (permissionIds.length) {
      await this.assignPermissionsInternal(role.id, permissionIds);
    }

    // Return with permissions
    const created = await this.findOneInternal(role.id);
    return this.transformToDetailResponse(created);
  }

  // Get all roles (paginated list view with search)
  async findAll(
    page: number = 1,
    pageSize: number = 10,
    search?: string,
  ): Promise<{
    data: RoleListItemDto[];
    meta: {
      currentPage: number;
      pageSize: number;
      totalPages: number;
      currentRows: number;
      totalRows: number;
      hasNextPage: boolean;
      hasPrevPage: boolean;
    };
  }> {
    const skip = (page - 1) * pageSize;

    const query = this.roleRepo
      .createQueryBuilder('role')
      .leftJoinAndSelect('role.rolePermissions', 'rolePermissions');

    if (search) {
      const searchPattern = `%${search}%`;
      query.where('role.name LIKE :search', { search: searchPattern });
    }

    const [roles, totalRows] = await query
      .orderBy('role.createdAt', 'DESC')
      .skip(skip)
      .take(pageSize)
      .getManyAndCount();

    // Calculate admin user count for each role
    const data = await Promise.all(
      roles.map(async (r) => {
        const adminUserCount = await this.adminRepo.count({
          where: { customRoleId: r.id },
        });
        return this.transformToListResponse(r, adminUserCount);
      }),
    );
    const totalPages = Math.ceil(totalRows / pageSize);
    const currentRows = Math.min(pageSize, totalRows - skip);

    return {
      data,
      meta: {
        currentPage: page,
        pageSize,
        totalPages,
        currentRows: Math.max(0, currentRows),
        totalRows,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  // Get single role with full details
  async findOneDetail(id: string): Promise<RoleDetailDto> {
    const role = await this.findOneInternal(id);
    return this.transformToDetailResponse(role);
  }

  // Internal method to get role entity with relations
  private async findOneInternal(id: string): Promise<Role> {
    const role = await this.roleRepo.findOne({
      where: { id },
      relations: ['rolePermissions', 'rolePermissions.permission'],
    });

    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  // Update role
  async updateRole(
    id: string,
    name?: string,
    modulePermissions?: ModulePermissionDto[],
  ): Promise<RoleDetailDto> {
    const role = await this.findOneInternal(id);

    // Update name if provided
    if (name && name !== role.name) {
      const exists = await this.roleRepo.findOne({ where: { name } });
      if (exists) throw new ConflictException('Role name already exists');
      role.name = name;
      await this.roleRepo.save(role);
    }

    // Update permissions if provided
    if (modulePermissions) {
      const permissionIds =
        await this.mapModulePermissionsToIds(modulePermissions);
      await this.assignPermissionsInternal(id, permissionIds);
    }

    const updated = await this.findOneInternal(id);
    return this.transformToDetailResponse(updated);
  }

  // Delete role
  async deleteRole(id: string) {
    const role = await this.findOneInternal(id);

    // Check if role is assigned to any sub-admins
    const countAdmins = await this.adminRepo.count({
      where: { customRoleId: id },
    });

    if (countAdmins > 0) {
      throw new ConflictException(
        `Cannot delete role "${role.name}" — it is assigned to ${countAdmins} admin(s). ` +
          `Please unassign this role from all admins before deletion.`,
      );
    }

    await this.roleRepo.remove(role);
  }

  // ============================================
  // PRIVATE HELPER METHODS
  // ============================================

  // Map module permissions with boolean flags to permission IDs
  private async mapModulePermissionsToIds(
    modulePermissions: ModulePermissionDto[],
  ): Promise<string[]> {
    const permissionIds: string[] = [];

    for (const mp of modulePermissions) {
      const actions: string[] = [];
      if (mp.view) actions.push('VIEW');
      if (mp.add) actions.push('ADD');
      if (mp.edit) actions.push('EDIT');
      if (mp.delete) actions.push('DELETE');

      if (actions.length === 0) {
        continue; // Skip if no actions are enabled
      }

      const perms = await this.permRepo.find({
        where: {
          module: mp.module,
          action: In(actions),
        },
      });

      if (perms.length !== actions.length) {
        throw new BadRequestException(
          `Invalid permissions for module: ${mp.module}`,
        );
      }

      permissionIds.push(...perms.map((p) => p.id));
    }

    return permissionIds;
  }

  // Assign permissions internally (bulk replace)
  private async assignPermissionsInternal(
    roleId: string,
    permissionIds: string[],
  ) {
    // Delete existing
    await this.rolePermRepo.delete({ roleId });

    // Insert new
    if (permissionIds.length > 0) {
      const newPerms = permissionIds.map((permissionId) =>
        this.rolePermRepo.create({ roleId, permissionId }),
      );
      await this.rolePermRepo.save(newPerms);
    }
  }

  // Transform Role entity to detailed response DTO
  private transformToDetailResponse(role: Role): RoleDetailDto {
    // Group permissions by module
    const moduleMap = new Map<string, ModulePermissionResponseDto>();

    for (const rp of role.rolePermissions) {
      const module = rp.permission.module;

      if (!moduleMap.has(module)) {
        moduleMap.set(module, {
          module,
          view: false,
          add: false,
          edit: false,
          delete: false,
        });
      }

      const modulePerms = moduleMap.get(module)!;

      // Set action flags
      switch (rp.permission.action) {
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

    return {
      id: role.id,
      name: role.name,
      permissions: Array.from(moduleMap.values()),
      createdBy: role.createdBy,
      createdAt: role.createdAt,
    };
  }

  // Transform Role entity to list item DTO
  private transformToListResponse(
    role: Role,
    adminUserCount: number = 0,
  ): RoleListItemDto {
    return {
      id: role.id,
      name: role.name,
      adminUserCount,
      createdAt: role.createdAt,
    };
  }
}
