import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
  HttpStatus,
} from '@nestjs/common';
import { VendorStaffAuthService } from './vendor-staff-auth.service';
import { CreateVendorStaffDto } from './dto/create-vendor-staff.dto';
import { VendorStaffLoginDto } from './dto/vendor-staff-login.dto';
import { RefreshTokenDto } from '../admin-auth/dto/refresh-token.dto';
import { VendorStaffGuard } from '../../common/guards/vendor-staff.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthService } from '../auth/auth.service';
import { ResponseUtil } from '../../common/utils/response.util';
import { AuthenticatedRequest } from '../../common/types/auth.types';

@Controller('vendor-staff-auth')
export class VendorStaffAuthController {
  constructor(
    private readonly vendorStaffAuthService: VendorStaffAuthService,
    private readonly authService: AuthService,
  ) {}

  @Post('register')
  @UseGuards(JwtAuthGuard, VendorStaffGuard)
  async register(
    @Body() createDto: CreateVendorStaffDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const tokens = await this.vendorStaffAuthService.register(
      createDto,
      req.user.sub,
    );

    return ResponseUtil.created(tokens, 'Vendor staff registered successfully');
  }

  @Post('login')
  async login(@Body() loginDto: VendorStaffLoginDto) {
    const tokens = await this.vendorStaffAuthService.login(loginDto);
    return ResponseUtil.success(
      tokens,
      'Vendor staff login successful',
      HttpStatus.OK,
    );
  }

  @Post('refresh-token')
  @UseGuards(JwtAuthGuard, VendorStaffGuard)
  async refreshToken(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const { accessToken } = await this.vendorStaffAuthService.refreshToken(
      refreshTokenDto.refreshToken,
      req.user.sub,
    );
    return ResponseUtil.success(
      { accessToken },
      'Vendor staff token refreshed successfully',
      HttpStatus.OK,
    );
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard, VendorStaffGuard)
  async getProfile(@Request() req: AuthenticatedRequest) {
    const profile = await this.vendorStaffAuthService.getProfile(req.user.sub);
    return ResponseUtil.success(
      profile,
      'Vendor staff profile retrieved successfully',
      HttpStatus.OK,
    );
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard, VendorStaffGuard)
  logout() {
    return ResponseUtil.success(
      null,
      'Vendor staff logout successful',
      HttpStatus.OK,
    );
  }
}
