import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WarehouseUser } from '../entities/warehouse-user.entity';
import { WarehouseUserRole } from '../../../../common/src/enums';
import { Warehouse } from '../entities/warehouse.entity';
import { CustomJwtService } from '../../../../common/src/auth/jwt.service';
import { JwtPayload, TokenPair } from '../../../../common/src/types';
import { PasswordUtil } from '../../../../common/src/utils/password.util';
import { CreateWarehouseUserDto } from '../dto/create-warehouse-user.dto';
import { WarehouseLoginDto } from '../dto/warehouse-login.dto';
import { WarehouseUserProfileResponseDto } from '../dto/warehouse-user-profile-response.dto';

@Injectable()
export class WarehouseAuthService {
  constructor(
    @InjectRepository(WarehouseUser)
    private readonly warehouseUserRepository: Repository<WarehouseUser>,
    @InjectRepository(Warehouse)
    private readonly warehouseRepository: Repository<Warehouse>,
    private readonly customJwtService: CustomJwtService,
  ) {}

  async register(
    createDto: CreateWarehouseUserDto,
    adminId: string,
  ): Promise<TokenPair> {
    // Check if warehouse user with this email already exists
    const existingUser = await this.warehouseUserRepository.findOne({
      where: { email: createDto.email },
    });

    if (existingUser) {
      throw new ConflictException(
        'Warehouse user with this email already exists',
      );
    }

    // Verify warehouse exists (only if warehouseId is provided)
    if (createDto.warehouseId) {
      const warehouse = await this.warehouseRepository.findOne({
        where: { id: createDto.warehouseId },
      });

      if (!warehouse) {
        throw new NotFoundException('Warehouse not found');
      }

      if (!warehouse.isActive) {
        throw new ForbiddenException('Warehouse is inactive');
      }
    }

    // Validate password strength
    const passwordValidation = PasswordUtil.validate(createDto.password);
    if (!passwordValidation.valid) {
      throw new ConflictException(passwordValidation.message);
    }

    // Hash password
    const passwordHash = await PasswordUtil.hash(createDto.password);

    // Generate fullName from firstName and lastName
    const fullName = `${createDto.firstName} ${createDto.lastName}`.trim();

    // Create warehouse user
    const warehouseUser = this.warehouseUserRepository.create({
      email: createDto.email,
      passwordHash: passwordHash,
      firstName: createDto.firstName,
      lastName: createDto.lastName,
      fullName,
      role: createDto.role,
      warehouseId: createDto.warehouseId || undefined,
      createdByAdminId: adminId,
      isActive: true,
    });

    const savedUser = await this.warehouseUserRepository.save(warehouseUser);

    // Generate JWT tokens
    // Map warehouse role to JWT role
    const mappedRole =
      savedUser.role === WarehouseUserRole.WAREHOUSE_ADMIN
        ? 'admin'
        : 'warehouse_manager';
    const payload: Partial<JwtPayload> = {
      sub: savedUser.id,
      email: savedUser.email,
      role: mappedRole,
      type: 'warehouse',
      warehouseId: savedUser.warehouseId,
      auth_source: 'local',
    };

    return this.customJwtService.generateTokenPair(payload);
  }

  async login(loginDto: WarehouseLoginDto): Promise<TokenPair> {
    // Find warehouse user by email with custom roles and permissions
    const user = await this.warehouseUserRepository.findOne({
      where: { email: loginDto.email },
      relations: [
        'warehouse',
        'customRoles',
        'customRoles.rolePermissions',
        'customRoles.rolePermissions.permission',
      ],
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Check if user is active
    if (!user.isActive) {
      throw new UnauthorizedException(
        'Account is inactive. Please contact administrator.',
      );
    }

    // Check if warehouse is active
    if (!user.warehouse.isActive) {
      throw new UnauthorizedException(
        'Warehouse is inactive. Please contact administrator.',
      );
    }

    // Verify password
    const isPasswordValid = await PasswordUtil.compare(
      loginDto.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Extract permissions from custom roles
    const permissions =
      user.customRoles?.flatMap((role) =>
        role.rolePermissions.map((rp) => rp.permission.name),
      ) ?? [];

    // Generate JWT tokens
    // Map warehouse role to JWT role
    const mappedRole =
      user.role === WarehouseUserRole.WAREHOUSE_ADMIN
        ? 'admin'
        : 'warehouse_manager';
    const payload: Partial<JwtPayload> = {
      sub: user.id,
      email: user.email,
      role: mappedRole,
      type: 'warehouse',
      warehouseId: user.warehouseId,
      permissions,
      auth_source: 'local',
    };

    return this.customJwtService.generateTokenPair(payload);
  }

  async refreshToken(
    refreshToken: string,
    userId: string,
  ): Promise<{ accessToken: string }> {
    // Find warehouse user
    const user = await this.warehouseUserRepository.findOne({
      where: { id: userId },
      relations: ['warehouse'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is inactive');
    }

    if (!user.warehouse.isActive) {
      throw new UnauthorizedException('Warehouse is inactive');
    }

    // Create payload for new access token
    // Map warehouse role to JWT role
    const mappedRole =
      user.role === WarehouseUserRole.WAREHOUSE_ADMIN
        ? 'admin'
        : 'warehouse_manager';
    const payload: Partial<JwtPayload> = {
      sub: user.id,
      email: user.email,
      role: mappedRole,
      type: 'warehouse',
      warehouseId: user.warehouseId,
      auth_source: 'local',
    };

    // Generate new access token
    const accessToken = this.customJwtService.refreshAccessToken(
      refreshToken,
      payload as JwtPayload,
    );

    return { accessToken };
  }

  async getProfile(userId: string): Promise<WarehouseUserProfileResponseDto> {
    const user = await this.warehouseUserRepository.findOne({
      where: { id: userId },
      relations: ['warehouse'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: user.fullName,
      role: user.role,
      warehouseId: user.warehouseId,
      warehouse: {
        id: user.warehouse.id,
        name: user.warehouse.name,
        code: user.warehouse.code,
      },
      isActive: user.isActive,
      allowSensitiveInfo: user.allowSensitiveInfo,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
