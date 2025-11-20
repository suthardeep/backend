import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { VendorStaffAuthService } from './vendor-staff-auth.service';
import { CreateVendorStaffDto } from './dto/create-vendor-staff.dto';
import { VendorStaffLoginDto } from './dto/vendor-staff-login.dto';
import { RefreshTokenDto } from '../admin-auth/dto/refresh-token.dto';
import { VendorStaffGuard } from '../../common/guards/vendor-staff.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthService } from '../auth/auth.service';

@Controller('vendor-staff-auth')
export class VendorStaffAuthController {
  constructor(
    private readonly vendorStaffAuthService: VendorStaffAuthService,
    private readonly authService: AuthService,
  ) {}

  @Post('register')
  async register(@Body() createDto: CreateVendorStaffDto, @Request() req) {
    // Extract token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new Error('Authorization token required');
    }

    const token = authHeader.substring(7);

    // Validate Keycloak token and get vendor's keycloak user ID
    const keycloakUser = await this.authService.validateKeycloakToken(token);

    const tokens = await this.vendorStaffAuthService.register(
      createDto,
      keycloakUser.keycloakUserId,
    );

    return {
      success: true,
      message: 'Vendor staff registered successfully',
      data: tokens,
    };
  }

  @Post('login')
  async login(@Body() loginDto: VendorStaffLoginDto) {
    const tokens = await this.vendorStaffAuthService.login(loginDto);
    return {
      success: true,
      message: 'Login successful',
      data: tokens,
    };
  }

  @Post('refresh-token')
  @UseGuards(JwtAuthGuard, VendorStaffGuard)
  async refreshToken(@Body() refreshTokenDto: RefreshTokenDto, @Request() req) {
    const { accessToken } = await this.vendorStaffAuthService.refreshToken(
      refreshTokenDto.refreshToken,
      req.user.sub,
    );
    return {
      success: true,
      message: 'Token refreshed successfully',
      data: { accessToken },
    };
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard, VendorStaffGuard)
  async getProfile(@Request() req) {
    const profile = await this.vendorStaffAuthService.getProfile(req.user.sub);
    return {
      success: true,
      data: profile,
    };
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard, VendorStaffGuard)
  async logout() {
    return {
      success: true,
      message: 'Logout successful',
    };
  }
}
