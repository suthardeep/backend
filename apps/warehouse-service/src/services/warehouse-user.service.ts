import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { WarehouseUser } from '../entities/warehouse-user.entity';
import { WarehouseRole } from '../entities/warehouse-role.entity';
import { CreateWarehouseStaffDto } from '../dto/create-warehouse-staff.dto';
import { UpdateWarehouseStaffDto } from '../dto/update-warehouse-staff.dto';
import {
  WarehouseStaffListItemDto,
  WarehouseStaffDetailDto,
  WarehouseStaffRoleDto,
} from '../dto/warehouse-staff-response.dto';
import { PasswordUtil } from '../../../../common/src/utils/password.util';
import { ModulePermissionResponseDto } from '../dto/warehouse-role-response.dto';
import { PermissionAction } from '../../../../common/src/enums';
import { PaginationMetaDto } from '../../../../common/src/dto/pagination-response.dto';
import { PaginationHelper } from '../../../../common/src/helpers/pagination.helper';

@Injectable()
export class WarehouseUserService {
  constructor(
    @InjectRepository(WarehouseUser)
    private warehouseUserRepo: Repository<WarehouseUser>,

    @InjectRepository(WarehouseRole)
    private roleRepo: Repository<WarehouseRole>,
  ) {}

  // Transform role entity to DTO
  private transformRoleToDto(role: WarehouseRole): WarehouseStaffRoleDto {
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

  // Create warehouse staff
  async createWarehouseStaff(
    dto: CreateWarehouseStaffDto,
    createdByAdminId: string,
  ): Promise<WarehouseStaffDetailDto> {
    // Check email uniqueness
    const exists = await this.warehouseUserRepo.findOne({
      where: { email: dto.email },
    });
    if (exists) {
      throw new ConflictException('Email already exists');
    }

    // Validate custom roles if provided
    let customRoles: WarehouseRole[] = [];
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

    // Generate fullName from firstName and lastName
    const fullName = `${dto.firstName} ${dto.lastName}`.trim();

    // Create warehouse user
    const warehouseUser = this.warehouseUserRepo.create({
      firstName: dto.firstName,
      lastName: dto.lastName,
      fullName,
      email: dto.email,
      passwordHash,
      role: dto.role,
      warehouseId: dto.warehouseId,
      customRoleId: dto.customRoleIds?.[0],
      profileImageUrl: dto.profileImageUrl,
      isActive: true,
      createdByAdminId,
      customRoles,
    });

    await this.warehouseUserRepo.save(warehouseUser);

    // Fetch with relations and return directly
    return await this.findOne(warehouseUser.id);
  }

  // List all warehouse staff with pagination and search
  async findAll(
    page: number = 1,
    pageSize: number = 10,
    search?: string,
    warehouseId?: string,
  ): Promise<{ data: WarehouseStaffListItemDto[]; meta: PaginationMetaDto }> {
    const skip = (page - 1) * pageSize;

    const query = this.warehouseUserRepo
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.customRoles', 'customRoles');

    if (warehouseId) {
      query.andWhere('user.warehouseId = :warehouseId', { warehouseId });
    }

    if (search) {
      const searchPattern = `%${search}%`;
      query.andWhere(
        '(user.fullName LIKE :search OR user.email LIKE :search)',
        { search: searchPattern },
      );
    }

    query.orderBy('user.createdAt', 'DESC').skip(skip).take(pageSize);

    const [users, total] = await query.getManyAndCount();

    const data = users.map((user) => ({
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: user.fullName,
      role: user.role,
      warehouseId: user.warehouseId,
      customRoleNames: user.customRoles?.map((role) => role.name) ?? undefined,
      profileImageUrl: user.profileImageUrl ?? undefined,
      isActive: user.isActive,
      allowSensitiveInfo: user.allowSensitiveInfo,
      createdAt: user.createdAt,
    }));

    const meta = PaginationHelper.buildMeta(page, pageSize, total, data.length);

    return { data, meta };
  }

  // Get single warehouse staff with full details
  async findOne(id: string): Promise<WarehouseStaffDetailDto> {
    const user = await this.warehouseUserRepo.findOne({
      where: { id },
      relations: [
        'customRoles',
        'customRoles.rolePermissions',
        'customRoles.rolePermissions.permission',
      ],
    });

    if (!user) {
      throw new NotFoundException('Warehouse user not found');
    }

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: user.fullName,
      role: user.role,
      warehouseId: user.warehouseId,
      customRoles: user.customRoles
        ? user.customRoles.map((role) => this.transformRoleToDto(role))
        : undefined,
      profileImageUrl: user.profileImageUrl,
      isActive: user.isActive,
      allowSensitiveInfo: user.allowSensitiveInfo,
      createdAt: user.createdAt,
    };
  }

  // Update warehouse staff
  async updateWarehouseStaff(
    id: string,
    updateDto: UpdateWarehouseStaffDto,
  ): Promise<WarehouseStaffDetailDto> {
    const user = await this.warehouseUserRepo.findOne({
      where: { id },
      relations: ['customRoles'],
    });

    if (!user) {
      throw new NotFoundException('Warehouse user not found');
    }

    // Update basic fields if provided
    if (updateDto.firstName !== undefined) user.firstName = updateDto.firstName;
    if (updateDto.lastName !== undefined) user.lastName = updateDto.lastName;

    // Auto-generate fullName from firstName and lastName if both are provided
    if (updateDto.firstName !== undefined || updateDto.lastName !== undefined) {
      const firstName = updateDto.firstName ?? user.firstName ?? '';
      const lastName = updateDto.lastName ?? user.lastName ?? '';
      user.fullName = `${firstName} ${lastName}`.trim();
    }

    if (updateDto.warehouseId !== undefined)
      user.warehouseId = updateDto.warehouseId;
    if (updateDto.profileImageUrl !== undefined)
      user.profileImageUrl = updateDto.profileImageUrl;
    if (updateDto.isActive !== undefined) user.isActive = updateDto.isActive;
    if (updateDto.allowSensitiveInfo !== undefined)
      user.allowSensitiveInfo = updateDto.allowSensitiveInfo;

    // Update email if provided and unique
    if (updateDto.email && updateDto.email !== user.email) {
      const emailExists = await this.warehouseUserRepo.findOne({
        where: { email: updateDto.email },
      });
      if (emailExists) {
        throw new ConflictException('Email already in use');
      }
      user.email = updateDto.email;
    }

    // Update password if provided
    if (updateDto.password) {
      user.passwordHash = await PasswordUtil.hash(updateDto.password);
    }

    // Update custom roles if provided
    if (updateDto.customRoleIds && updateDto.customRoleIds.length > 0) {
      const customRoles = await this.roleRepo.find({
        where: { id: In(updateDto.customRoleIds) },
      });
      if (customRoles.length !== updateDto.customRoleIds.length) {
        throw new NotFoundException('One or more custom roles not found');
      }
      user.customRoles = customRoles;
    } else if (updateDto.customRoleIds?.length === 0) {
      // Clear roles if empty array is provided
      user.customRoles = [];
    }

    await this.warehouseUserRepo.save(user);

    // Return updated user with full details
    return this.findOne(id);
  }
}
