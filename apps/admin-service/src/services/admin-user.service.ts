import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { AdminUser } from '../entities/admin-user.entity';
import { Role } from '../entities/role.entity';
import { CreateSubAdminDto } from '../dto/create-sub-admin.dto';
import {
  SubAdminListItemDto,
  SubAdminDetailDto,
  SubAdminRoleDto,
} from '../dto/sub-admin-response.dto';
import { PasswordUtil } from '../../../../common/src/utils/password.util';
import { ModulePermissionResponseDto } from '../dto/role-response.dto';
import { AdminRole, PermissionAction } from '../../../../common/src/enums';
import { PaginationMetaDto } from '../../../../common/src/dto/api-response.dto';
import { ResponseUtil } from '../../../../common/src/utils/response.util';

@Injectable()
export class AdminUserService {
  constructor(
    @InjectRepository(AdminUser)
    private adminRepo: Repository<AdminUser>,

    @InjectRepository(Role)
    private roleRepo: Repository<Role>,
  ) {}

  // Transform role entity to DTO
  private transformRoleToDto(role: Role): SubAdminRoleDto {
    const moduleMap = new Map<string, ModulePermissionResponseDto>();

    for (const rp of role.rolePermissions) {
      const module = rp.permission.module;

      if (!moduleMap.has(module)) {
        moduleMap.set(module, {
          module,
          view: false,
          read: false,
          edit: false,
          delete: false,
        });
      }

      const modulePerms = moduleMap.get(module)!;

      switch (rp.permission.action) {
        case PermissionAction.VIEW:
          modulePerms.view = true;
          break;
        case PermissionAction.READ:
          modulePerms.read = true;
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
    };
  }

  // Create sub-admin
  async createSubAdmin(dto: CreateSubAdminDto): Promise<SubAdminDetailDto> {
    // Check email uniqueness
    const exists = await this.adminRepo.findOne({
      where: { email: dto.email },
    });
    if (exists) {
      throw new ConflictException('Email already exists');
    }

    // Validate custom roles if provided
    let customRoles: Role[] = [];
    if (dto.customRoleIds && dto.customRoleIds.length > 0) {
      customRoles = await this.roleRepo.find({
        where: { id: In(dto.customRoleIds) },
      });
      if (customRoles.length !== dto.customRoleIds.length) {
        throw new NotFoundException('One or more custom roles not found');
      }
    }

    // Hash the provided password
    const passwordHash = await PasswordUtil.hash(dto.password);

    // Create admin user
    const admin = this.adminRepo.create({
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      passwordHash,
      role: AdminRole.ADMIN,
      customRoleId: dto.customRoleIds?.[0] || null,
      profileImageUrl: dto.profileImageUrl || null,
      isActive: true,
      customRoles,
    });

    await this.adminRepo.save(admin);

    // Fetch with relations and return directly
    return await this.findOne(admin.id);
  }

  // List all sub-admins with pagination
  async findAll(
    page: number = 1,
    pageSize: number = 10,
  ): Promise<{ data: SubAdminListItemDto[]; meta: PaginationMetaDto }> {
    const skip = (page - 1) * pageSize;

    const [admins, total] = await this.adminRepo.findAndCount({
      where: { role: AdminRole.ADMIN },
      relations: ['customRoles'],
      order: { createdAt: 'DESC' },
      skip,
      take: pageSize,
    });

    const data = admins.map((admin) => ({
      id: admin.id,
      firstName: admin.firstName,
      lastName: admin.lastName,
      email: admin.email,
      customRoleNames: admin.customRoles?.map((role) => role.name) ?? undefined,
      profileImageUrl: admin.profileImageUrl ?? undefined,
      isActive: admin.isActive,
      createdAt: admin.createdAt,
    }));

    const meta = ResponseUtil.createPaginationMeta(page, pageSize, total);

    return { data, meta };
  }

  // Get single sub-admin with full details
  async findOne(id: string): Promise<SubAdminDetailDto> {
    const admin = await this.adminRepo.findOne({
      where: { id },
      relations: [
        'customRoles',
        'customRoles.rolePermissions',
        'customRoles.rolePermissions.permission',
      ],
    });

    if (!admin) {
      throw new NotFoundException('Admin not found');
    }

    return {
      id: admin.id,
      firstName: admin.firstName,
      lastName: admin.lastName,
      email: admin.email,
      customRoles: admin.customRoles
        ? admin.customRoles.map((role) => this.transformRoleToDto(role))
        : undefined,
      profileImageUrl: admin.profileImageUrl,
      isActive: admin.isActive,
      createdAt: admin.createdAt,
    };
  }
}
