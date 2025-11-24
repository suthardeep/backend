import {
  Controller,
  Post,
  Get,
  Body,
  Headers,
  BadRequestException,
  Param,
  UseGuards,
  Request,
  HttpStatus,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ResponseUtil } from '../common/utils/response.util';
import { AuthService } from '../services/auth/auth.service';
import { AuthProfileService } from '../services/auth/auth-profile.service';
import { UserService } from '../services/user/user.service';
import { AdminAuthService } from '../services/admin-auth/admin-auth.service';
import { WarehouseService } from '../services/warehouse/warehouse.service';
import { WarehouseAuthService } from '../services/warehouse-auth/warehouse-auth.service';
import { VendorStaffAuthService } from '../services/vendor-staff-auth/vendor-staff-auth.service';
import { SendOtpDto } from '../services/auth/dto/send-otp.dto';
import { VerifyOtpDto } from '../services/auth/dto/verify-otp.dto';
import { RefreshTokenDto } from '../services/auth/dto/refresh-token.dto';
import { CrossPlatformLoginDto } from '../services/auth/dto/cross-platform-login.dto';
import { CreateCustomerProfileDto } from '../services/user/dto/create-customer-profile.dto';
import { RegisterAdminDto } from '../services/admin-auth/dto/register-admin.dto';
import { AdminLoginDto } from '../services/admin-auth/dto/admin-login.dto';
import { CreateWarehouseDto } from '../services/warehouse/dto/create-warehouse.dto';
import { CreateWarehouseUserDto } from '../services/warehouse-auth/dto/create-warehouse-user.dto';
import { WarehouseLoginDto } from '../services/warehouse-auth/dto/warehouse-login.dto';
import { CreateVendorStaffDto } from '../services/vendor-staff-auth/dto/create-vendor-staff.dto';
import { VendorStaffLoginDto } from '../services/vendor-staff-auth/dto/vendor-staff-login.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AdminGuard } from '../common/guards/admin.guard';
import { WarehouseGuard } from '../common/guards/warehouse.guard';
import { VendorStaffGuard } from '../common/guards/vendor-staff.guard';
import { JwtPayload } from '../common/auth/jwt.service';

@ApiTags('Aavak Retail API Gateway')
@Controller('api/v1')
export class GatewayController {
  constructor(
    private readonly authService: AuthService,
    private readonly authProfileService: AuthProfileService,
    private readonly userService: UserService,
    private readonly adminAuthService: AdminAuthService,
    private readonly warehouseService: WarehouseService,
    private readonly warehouseAuthService: WarehouseAuthService,
    private readonly vendorStaffAuthService: VendorStaffAuthService,
  ) {}

  @Post('auth/send-otp')
  @ApiOperation({
    summary: 'Send OTP to phone number for aavak-retail platform',
  })
  async sendOtp(@Body() dto: SendOtpDto) {
    const result = await this.authService.sendOtp(dto);
    return ResponseUtil.success(
      result,
      'OTP sent successfully to mobile number',
      HttpStatus.OK,
    );
  }

  @Post('auth/verify-otp')
  @ApiOperation({ summary: 'Verify OTP and get JWT tokens' })
  async verifyOtp(@Body() dto: VerifyOtpDto) {
    const result = await this.authService.verifyOtp(dto);
    return ResponseUtil.success(
      result,
      'OTP verified successfully. Authentication tokens generated.',
      HttpStatus.OK,
    );
  }

  @Get('auth/profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get auth profile with Keycloak data only (JWT Protected)',
  })
  async getAuthProfile(@Request() req: ExpressRequest & { user: any }) {
    console.log('🔍 [AUTH PROFILE] Request started');

    try {
      console.log('✅ [AUTH PROFILE] JWT validated. User payload:', req.user);
      const userId = (req.user as { sub: string }).sub; // Keycloak user ID from JWT
      const authHeader = req.headers.authorization;

      if (!authHeader) {
        throw new BadRequestException('Authorization header missing');
      }

      // Get auth profile from aavak-sso service
      console.log(
        '🔍 [AUTH PROFILE] Getting profile from aavak-sso for user:',
        userId,
      );
      const profile = await this.authService.getUserProfileFromSso(
        userId,
        authHeader,
      );
      console.log(
        '✅ [AUTH PROFILE] Profile retrieved successfully from aavak-sso',
      );

      return ResponseUtil.success(
        profile,
        'Authentication profile retrieved successfully',
        HttpStatus.OK,
      );
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      const errorStack = error instanceof Error ? error.stack : undefined;
      console.log('❌ [AUTH PROFILE] Error occurred:', errorMessage);
      console.log('❌ [AUTH PROFILE] Error stack:', errorStack);
      throw new BadRequestException('Invalid token or user not found');
    }
  }

  @Post('auth/refresh-token')
  @ApiOperation({ summary: 'Refresh JWT access token' })
  async refreshToken(@Body() dto: RefreshTokenDto) {
    const result = await this.authService.refreshToken(dto.refresh_token);
    return ResponseUtil.success(
      result,
      'Access token refreshed successfully',
      HttpStatus.OK,
    );
  }

  @Post('auth/cross-platform-login')
  @ApiOperation({ summary: 'Cross-platform login using hash token' })
  async crossPlatformLogin(@Body() dto: CrossPlatformLoginDto) {
    const result = await this.authService.crossPlatformLogin(dto);
    return ResponseUtil.success(
      result,
      'Cross-platform login successful',
      HttpStatus.OK,
    );
  }

  @Get('customer/profile')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get customer profile with completion status (JWT Protected)',
  })
  async getCustomerProfile(@Headers('authorization') authHeader: string) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Authorization header required');
    }

    const token = authHeader.substring(7);

    try {
      // Validate token and get user info
      const tokenPayload = (await this.authService.validateSsoToken(token)) as {
        keycloakUserId: string;
      };

      // Get customer profile (Keycloak + Customer data combined)
      const profile = await this.userService.getProfile(
        tokenPayload.keycloakUserId,
      );

      return ResponseUtil.success(
        profile,
        'Customer profile retrieved successfully',
        HttpStatus.OK,
      );
    } catch {
      throw new BadRequestException('Invalid token or user not found');
    }
  }

  @Post('customer/profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create customer profile (JWT Protected)' })
  async createCustomerProfile(
    @Headers('authorization') authHeader: string,
    @Body() dto: CreateCustomerProfileDto,
  ) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Authorization header required');
    }

    const token = authHeader.substring(7);

    try {
      // Validate token and get user info
      const tokenPayload = (await this.authService.validateSsoToken(token)) as {
        keycloakUserId: string;
      };

      // Create customer profile
      const customerProfile = await this.userService.createCustomerProfile(
        tokenPayload.keycloakUserId,
        dto,
      );

      return ResponseUtil.created(
        customerProfile,
        'Customer profile created successfully',
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        'Failed to create customer profile: ' + message,
      );
    }
  }

  // ========== ADMIN AUTHENTICATION ==========
  @Post('admin/auth/register')
  @ApiOperation({ summary: 'Register new admin user' })
  async registerAdmin(@Body() dto: RegisterAdminDto) {
    const tokens = await this.adminAuthService.register(dto);
    return ResponseUtil.created(tokens, 'Admin registered successfully');
  }

  @Post('admin/auth/login')
  @ApiOperation({ summary: 'Admin login with email and password' })
  async adminLogin(@Body() dto: AdminLoginDto) {
    const tokens = await this.adminAuthService.login(dto);
    return ResponseUtil.success(
      tokens,
      'Admin login successful',
      HttpStatus.OK,
    );
  }

  @Post('admin/auth/refresh-token')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Refresh admin access token' })
  async adminRefreshToken(
    @Body() dto: RefreshTokenDto,
    @Request() req: ExpressRequest & { user: JwtPayload },
  ) {
    const { accessToken } = await this.adminAuthService.refreshToken(
      dto.refresh_token,
      req.user.sub,
    );
    return ResponseUtil.success(
      { accessToken },
      'Admin token refreshed successfully',
      HttpStatus.OK,
    );
  }

  @Get('admin/auth/profile')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get admin profile' })
  async getAdminProfile(@Request() req: ExpressRequest & { user: JwtPayload }) {
    const profile = await this.adminAuthService.getProfile(req.user.sub);
    return ResponseUtil.success(
      profile,
      'Admin profile retrieved successfully',
      HttpStatus.OK,
    );
  }

  @Post('admin/auth/logout')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin logout' })
  adminLogout() {
    return ResponseUtil.success(null, 'Admin logout successful', HttpStatus.OK);
  }

  // ========== WAREHOUSE MANAGEMENT ==========
  @Post('admin/warehouse')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create new warehouse (Admin only)' })
  async createWarehouse(
    @Body() dto: CreateWarehouseDto,
    @Request() req: ExpressRequest & { user: JwtPayload },
  ) {
    const warehouse = await this.warehouseService.createWarehouse(
      dto,
      req.user.sub,
    );
    return ResponseUtil.created(warehouse, 'Warehouse created successfully');
  }

  @Get('admin/warehouse/:id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get warehouse by ID (Admin only)' })
  async getWarehouse(@Param('id') id: string) {
    const warehouse = await this.warehouseService.getWarehouse(id);
    return ResponseUtil.success(
      warehouse,
      'Warehouse retrieved successfully',
      HttpStatus.OK,
    );
  }

  @Get('admin/warehouse')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all warehouses (Admin only)' })
  async getAllWarehouses() {
    const warehouses = await this.warehouseService.getAllWarehouses();
    return ResponseUtil.success(
      warehouses,
      'Warehouses retrieved successfully',
      HttpStatus.OK,
    );
  }

  // ========== WAREHOUSE USER AUTHENTICATION ==========
  @Post('warehouse/auth/register')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Register new warehouse user (Admin only)' })
  async registerWarehouseUser(
    @Body() dto: CreateWarehouseUserDto,
    @Request() req: ExpressRequest & { user: JwtPayload },
  ) {
    const tokens = await this.warehouseAuthService.register(dto, req.user.sub);
    return ResponseUtil.created(
      tokens,
      'Warehouse user registered successfully',
    );
  }

  @Post('warehouse/auth/login')
  @ApiOperation({ summary: 'Warehouse user login' })
  async warehouseLogin(@Body() dto: WarehouseLoginDto) {
    const tokens = await this.warehouseAuthService.login(dto);
    return ResponseUtil.success(
      tokens,
      'Warehouse user login successful',
      HttpStatus.OK,
    );
  }

  @Post('warehouse/auth/refresh-token')
  @UseGuards(JwtAuthGuard, WarehouseGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Refresh warehouse user access token' })
  async warehouseRefreshToken(
    @Body() dto: RefreshTokenDto,
    @Request() req: ExpressRequest & { user: JwtPayload },
  ) {
    const { accessToken } = await this.warehouseAuthService.refreshToken(
      dto.refresh_token,
      req.user.sub,
    );
    return ResponseUtil.success(
      { accessToken },
      'Warehouse token refreshed successfully',
      HttpStatus.OK,
    );
  }

  @Get('warehouse/auth/profile')
  @UseGuards(JwtAuthGuard, WarehouseGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get warehouse user profile' })
  async getWarehouseProfile(
    @Request() req: ExpressRequest & { user: JwtPayload },
  ) {
    const profile = await this.warehouseAuthService.getProfile(req.user.sub);
    return ResponseUtil.success(
      profile,
      'Warehouse user profile retrieved successfully',
      HttpStatus.OK,
    );
  }

  @Post('warehouse/auth/logout')
  @UseGuards(JwtAuthGuard, WarehouseGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Warehouse user logout' })
  warehouseLogout() {
    return ResponseUtil.success(
      null,
      'Warehouse user logout successful',
      HttpStatus.OK,
    );
  }

  // ========== VENDOR STAFF AUTHENTICATION ==========
  @Post('vendor-staff/auth/register')
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Register new vendor staff (Vendor only - Keycloak token required)',
  })
  async registerVendorStaff(
    @Body() dto: CreateVendorStaffDto,
    @Headers('authorization') authHeader: string,
  ) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Authorization header required');
    }

    const token = authHeader.substring(7);
    const keycloakUser = await this.authService.validateSsoToken(token);

    const tokens = await this.vendorStaffAuthService.register(
      dto,
      keycloakUser.keycloakUserId,
    );
    return ResponseUtil.created(tokens, 'Vendor staff registered successfully');
  }

  @Post('vendor-staff/auth/login')
  @ApiOperation({ summary: 'Vendor staff login' })
  async vendorStaffLogin(@Body() dto: VendorStaffLoginDto) {
    const tokens = await this.vendorStaffAuthService.login(dto);
    return ResponseUtil.success(
      tokens,
      'Vendor staff login successful',
      HttpStatus.OK,
    );
  }

  @Post('vendor-staff/auth/refresh-token')
  @UseGuards(JwtAuthGuard, VendorStaffGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Refresh vendor staff access token' })
  async vendorStaffRefreshToken(
    @Body() dto: RefreshTokenDto,
    @Request() req: ExpressRequest & { user: JwtPayload },
  ) {
    const { accessToken } = await this.vendorStaffAuthService.refreshToken(
      dto.refresh_token,
      req.user.sub,
    );
    return ResponseUtil.success(
      { accessToken },
      'Vendor staff token refreshed successfully',
      HttpStatus.OK,
    );
  }

  @Get('vendor-staff/auth/profile')
  @UseGuards(JwtAuthGuard, VendorStaffGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get vendor staff profile' })
  async getVendorStaffProfile(
    @Request() req: ExpressRequest & { user: JwtPayload },
  ) {
    const profile = await this.vendorStaffAuthService.getProfile(req.user.sub);
    return ResponseUtil.success(
      profile,
      'Vendor staff profile retrieved successfully',
      HttpStatus.OK,
    );
  }

  @Post('vendor-staff/auth/logout')
  @UseGuards(JwtAuthGuard, VendorStaffGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Vendor staff logout' })
  vendorStaffLogout() {
    return ResponseUtil.success(
      null,
      'Vendor staff logout successful',
      HttpStatus.OK,
    );
  }
}
