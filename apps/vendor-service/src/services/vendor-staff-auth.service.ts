import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VendorStaff } from '../entities/vendor-staff.entity';
import { Vendor } from '../entities/vendor.entity';
import { CustomJwtService } from '../../../../common/src/auth/jwt.service';
import { JwtPayload, TokenPair } from '../../../../common/src/types';
import { PasswordUtil } from '../../../../common/src/utils/password.util';
import { CreateVendorStaffDto } from '../dto/create-vendor-staff.dto';
import { VendorStaffLoginDto } from '../dto/vendor-staff-login.dto';
import { VendorStaffProfileResponseDto } from '../dto/vendor-staff-profile-response.dto';
import { VendorStaffRole } from '../entities/vendor-staff.entity';

@Injectable()
export class VendorStaffAuthService {
  /**
   * Maps VendorStaffRole enum to JwtPayload role type
   */
  private mapVendorStaffRoleToJwtRole(
    vendorStaffRole: VendorStaffRole,
  ): 'vendor_owner' | 'vendor_staff' {
    switch (vendorStaffRole) {
      case VendorStaffRole.MANAGER:
        return 'vendor_owner';
      case VendorStaffRole.STAFF:
      default:
        return 'vendor_staff';
    }
  }
  constructor(
    @InjectRepository(VendorStaff)
    private readonly vendorStaffRepository: Repository<VendorStaff>,
    @InjectRepository(Vendor)
    private readonly vendorRepository: Repository<Vendor>,
    private readonly customJwtService: CustomJwtService,
  ) {}

  async register(
    createDto: CreateVendorStaffDto,
    vendorKeycloakUserId: string,
  ): Promise<TokenPair> {
    // Find vendor by keycloak user ID with details
    const vendor = await this.vendorRepository.findOne({
      where: { keycloakUserId: vendorKeycloakUserId },
      relations: ['details'],
    });

    if (!vendor) {
      throw new NotFoundException('Vendor not found');
    }

    if (!vendor.details) {
      throw new ForbiddenException('Vendor details not found');
    }

    if (!vendor.details.isActive) {
      throw new ForbiddenException('Vendor account is inactive');
    }

    // Check if vendor staff with this email already exists
    const existingStaff = await this.vendorStaffRepository.findOne({
      where: { email: createDto.email },
    });

    if (existingStaff) {
      throw new ConflictException(
        'Vendor staff with this email already exists',
      );
    }

    // Validate password strength
    const passwordValidation = PasswordUtil.validate(createDto.password);
    if (!passwordValidation.valid) {
      throw new ConflictException(passwordValidation.message);
    }

    // Hash password
    const passwordHash = await PasswordUtil.hash(createDto.password);

    // Create vendor staff
    const vendorStaff = this.vendorStaffRepository.create({
      email: createDto.email,
      passwordHash,
      fullName: createDto.fullName,
      role: createDto.role,
      vendorId: vendor.id,
      createdByVendorKeycloakId: vendorKeycloakUserId,
      isActive: true,
    });

    const savedStaff = await this.vendorStaffRepository.save(vendorStaff);

    // Generate JWT tokens
    const payload: Partial<JwtPayload> = {
      sub: savedStaff.id,
      email: savedStaff.email,
      role: this.mapVendorStaffRoleToJwtRole(savedStaff.role),
      type: 'vendor',
      vendorId: savedStaff.vendorId,
      auth_source: 'local',
    };

    return this.customJwtService.generateTokenPair(payload);
  }

  async login(loginDto: VendorStaffLoginDto): Promise<TokenPair> {
    // Find vendor staff by email
    const staff = await this.vendorStaffRepository.findOne({
      where: { email: loginDto.email },
      relations: ['vendor', 'vendor.details'],
    });

    if (!staff) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Check if staff is active
    if (!staff.isActive) {
      throw new UnauthorizedException(
        'Account is inactive. Please contact vendor administrator.',
      );
    }

    // Check if vendor details exist
    if (!staff.vendor.details) {
      throw new UnauthorizedException(
        'Vendor details not found. Please contact support.',
      );
    }

    // Check if vendor is active
    if (!staff.vendor.details.isActive) {
      throw new UnauthorizedException(
        'Vendor is inactive. Please contact support.',
      );
    }

    // Verify password
    const isPasswordValid = await PasswordUtil.compare(
      loginDto.password,
      staff.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Generate JWT tokens
    const payload: Partial<JwtPayload> = {
      sub: staff.id,
      email: staff.email,
      role: this.mapVendorStaffRoleToJwtRole(staff.role),
      type: 'vendor',
      vendorId: staff.vendorId,
      auth_source: 'local',
    };

    return this.customJwtService.generateTokenPair(payload);
  }

  async refreshToken(
    refreshToken: string,
    userId: string,
  ): Promise<{ accessToken: string }> {
    // Find vendor staff
    const staff = await this.vendorStaffRepository.findOne({
      where: { id: userId },
      relations: ['vendor', 'vendor.details'],
    });

    if (!staff) {
      throw new NotFoundException('User not found');
    }

    if (!staff.isActive) {
      throw new UnauthorizedException('Account is inactive');
    }

    if (!staff.vendor.details) {
      throw new UnauthorizedException('Vendor details not found');
    }

    if (!staff.vendor.details.isActive) {
      throw new UnauthorizedException('Vendor is inactive');
    }

    // Create payload for new access token
    const payload: Partial<JwtPayload> = {
      sub: staff.id,
      email: staff.email,
      role: this.mapVendorStaffRoleToJwtRole(staff.role),
      type: 'vendor',
      vendorId: staff.vendorId,
      auth_source: 'local',
    };

    // Generate new access token
    const accessToken = this.customJwtService.refreshAccessToken(
      refreshToken,
      payload as JwtPayload,
    );

    return { accessToken };
  }

  async getProfile(userId: string): Promise<VendorStaffProfileResponseDto> {
    const staff = await this.vendorStaffRepository.findOne({
      where: { id: userId },
      relations: ['vendor', 'vendor.details'],
    });

    if (!staff) {
      throw new NotFoundException('User not found');
    }

    return {
      id: staff.id,
      email: staff.email,
      fullName: staff.fullName,
      role: staff.role,
      vendorId: staff.vendorId,
      vendor: {
        id: staff.vendor.id,
        businessName: staff.vendor.details?.businessName,
        email: staff.vendor.email,
      },
      isActive: staff.isActive,
      createdAt: staff.createdAt,
      updatedAt: staff.updatedAt,
    };
  }
}
