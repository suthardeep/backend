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
import { UpdateSubAdminDto } from '../dto/update-sub-admin.dto';
import {
  SubAdminListItemDto,
  SubAdminDetailDto,
  SubAdminRoleDto,
} from '../dto/sub-admin-response.dto';
import { PasswordUtil } from '../../../../common/src/utils/password.util';
import { ModulePermissionResponseDto } from '../dto/role-response.dto';
import { AdminRole, PermissionAction } from '../../../../common/src/enums';
import { PaginationMetaDto } from '../../../../common/src/dto/pagination-response.dto';
import { PaginationHelper } from '../../../../common/src/helpers/pagination.helper';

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
          add: false,
          edit: false,
          delete: false,
        });
      }

      const modulePerms = moduleMap.get(module)!;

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
      allowSensitiveInfo: dto.allowSensitiveInfo ?? false,
      customRoles,
    });

    await this.adminRepo.save(admin);

    // Fetch with relations and return directly
    return await this.findOne(admin.id);
  }

  // List all sub-admins with pagination and search
  async findAll(
    page: number = 1,
    pageSize: number = 10,
    search?: string,
  ): Promise<{ data: SubAdminListItemDto[]; meta: PaginationMetaDto }> {
    const skip = (page - 1) * pageSize;

    const query = this.adminRepo
      .createQueryBuilder('admin')
      .where('admin.role = :role', { role: AdminRole.ADMIN })
      .leftJoinAndSelect('admin.customRoles', 'customRoles');

    if (search) {
      const searchPattern = `%${search}%`;
      query.andWhere(
        '(admin.firstName LIKE :search OR admin.lastName LIKE :search OR admin.email LIKE :search)',
        { search: searchPattern },
      );
    }

    query.orderBy('admin.createdAt', 'DESC').skip(skip).take(pageSize);

    const [admins, total] = await query.getManyAndCount();

    const data = admins.map((admin) => ({
      id: admin.id,
      firstName: admin.firstName,
      lastName: admin.lastName,
      email: admin.email,
      customRoleNames: admin.customRoles?.map((role) => role.name) ?? undefined,
      profileImageUrl: admin.profileImageUrl ?? undefined,
      isActive: admin.isActive,
      allowSensitiveInfo: admin.allowSensitiveInfo,
      createdAt: admin.createdAt,
    }));

    const meta = PaginationHelper.buildMeta(page, pageSize, total, data.length);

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
      allowSensitiveInfo: admin.allowSensitiveInfo,
      createdAt: admin.createdAt,
    };
  }

  // Update sub-admin
  async updateSubAdmin(
    id: string,
    updateDto: UpdateSubAdminDto,
  ): Promise<SubAdminDetailDto> {
    const admin = await this.adminRepo.findOne({
      where: { id },
      relations: ['customRoles'],
    });

    if (!admin) {
      throw new NotFoundException('Sub-admin not found');
    }

    // Update basic fields if provided
    if (updateDto.firstName) admin.firstName = updateDto.firstName;
    if (updateDto.lastName) admin.lastName = updateDto.lastName;
    if (updateDto.profileImageUrl !== undefined)
      admin.profileImageUrl = updateDto.profileImageUrl;
    if (updateDto.isActive !== undefined) admin.isActive = updateDto.isActive;
    if (updateDto.allowSensitiveInfo !== undefined)
      admin.allowSensitiveInfo = updateDto.allowSensitiveInfo;

    // Update email if provided and unique
    if (updateDto.email && updateDto.email !== admin.email) {
      const emailExists = await this.adminRepo.findOne({
        where: { email: updateDto.email },
      });
      if (emailExists) {
        throw new ConflictException('Email already in use');
      }
      admin.email = updateDto.email;
    }

    // Update password if provided
    if (updateDto.password) {
      admin.passwordHash = await PasswordUtil.hash(updateDto.password);
    }

    // Update custom roles if provided
    if (updateDto.customRoleIds && updateDto.customRoleIds.length > 0) {
      const customRoles = await this.roleRepo.find({
        where: { id: In(updateDto.customRoleIds) },
      });
      if (customRoles.length !== updateDto.customRoleIds.length) {
        throw new NotFoundException('One or more custom roles not found');
      }
      admin.customRoles = customRoles;
    } else if (updateDto.customRoleIds?.length === 0) {
      // Clear roles if empty array is provided
      admin.customRoles = [];
    }

    await this.adminRepo.save(admin);

    // Return updated admin with full details
    return this.findOne(id);
  }
}
