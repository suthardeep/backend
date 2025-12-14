import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminUser } from '../entities/admin-user.entity';
import { CustomJwtService } from '../../../../common/src/auth/jwt.service';
import { JwtPayload, TokenPair } from '../../../../common/src/types';
import { PasswordUtil } from '../../../../common/src/utils/password.util';
import { RegisterAdminDto } from '../dto/register-admin.dto';
import { AdminLoginDto } from '../dto/admin-login.dto';
import { AdminProfileResponseDto } from '../dto/admin-profile-response.dto';
import { AdminRole } from '../../../../common/src/enums';

@Injectable()
export class AdminAuthService {
  constructor(
    @InjectRepository(AdminUser)
    private readonly adminUserRepository: Repository<AdminUser>,
    private readonly customJwtService: CustomJwtService,
  ) {}

  async register(registerDto: RegisterAdminDto): Promise<TokenPair> {
    // Check if admin with this email already exists
    const existingAdmin = await this.adminUserRepository.findOne({
      where: { email: registerDto.email },
    });

    if (existingAdmin) {
      throw new ConflictException('Admin with this email already exists');
    }

    // Validate password strength
    const passwordValidation = PasswordUtil.validate(registerDto.password);
    if (!passwordValidation.valid) {
      throw new ConflictException(passwordValidation.message);
    }

    // Hash password
    const passwordHash = await PasswordUtil.hash(registerDto.password);

    // Create admin user
    const adminUser = this.adminUserRepository.create({
      email: registerDto.email,
      passwordHash,
      firstName: registerDto.firstName || 'Admin',
      lastName: registerDto.lastName || 'User',
      role: registerDto.role || AdminRole.ADMIN,
      isActive: true,
    });

    const savedAdmin = await this.adminUserRepository.save(adminUser);

    // Generate JWT tokens
    const payload: Partial<JwtPayload> = {
      sub: savedAdmin.id,
      email: savedAdmin.email,
      role: savedAdmin.role,
      type: 'admin',
      auth_source: 'local',
    };

    return this.customJwtService.generateTokenPair(payload);
  }

  async login(loginDto: AdminLoginDto): Promise<TokenPair> {
    // Find admin by email
    const admin = await this.adminUserRepository.findOne({
      where: { email: loginDto.email },
    });

    if (!admin) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Check if admin is active
    if (!admin.isActive) {
      throw new UnauthorizedException(
        'Account is inactive. Please contact support.',
      );
    }

    // Verify password
    const isPasswordValid = await PasswordUtil.compare(
      loginDto.password,
      admin.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Generate JWT tokens
    const payload: Partial<JwtPayload> = {
      sub: admin.id,
      email: admin.email,
      role: admin.role,
      type: 'admin',
      auth_source: 'local',
    };

    return this.customJwtService.generateTokenPair(payload);
  }

  async refreshToken(
    refreshToken: string,
    userId: string,
  ): Promise<{ accessToken: string }> {
    // Find admin user
    const admin = await this.adminUserRepository.findOne({
      where: { id: userId },
    });

    if (!admin) {
      throw new NotFoundException('Admin not found');
    }

    if (!admin.isActive) {
      throw new UnauthorizedException('Account is inactive');
    }

    // Create payload for new access token
    const payload: Partial<JwtPayload> = {
      sub: admin.id,
      email: admin.email,
      role: admin.role,
      type: 'admin',
      auth_source: 'local',
    };

    // Generate new access token
    const accessToken = this.customJwtService.refreshAccessToken(
      refreshToken,
      payload as JwtPayload,
    );

    return { accessToken };
  }

  async getProfile(userId: string): Promise<AdminProfileResponseDto> {
    const admin = await this.adminUserRepository.findOne({
      where: { id: userId },
    });

    if (!admin) {
      throw new NotFoundException('Admin not found');
    }

    return {
      id: admin.id,
      email: admin.email,
      firstName: admin.firstName,
      lastName: admin.lastName,
      role: admin.role,
      isActive: admin.isActive,
      createdAt: admin.createdAt,
      updatedAt: admin.updatedAt,
    };
  }
}
