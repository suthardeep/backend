import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
  HttpStatus,
} from '@nestjs/common';
import { AdminAuthService } from './admin-auth.service';
import { RegisterAdminDto } from './dto/register-admin.dto';
import { AdminLoginDto } from './dto/admin-login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AdminGuard } from '../../common/guards/admin.guard';
import { ResponseUtil } from '../../common/utils/response.util';
import { AuthenticatedRequest } from '../../common/types/auth.types';

@Controller('admin-auth')
export class AdminAuthController {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  @Post('register')
  async register(@Body() registerDto: RegisterAdminDto) {
    const tokens = await this.adminAuthService.register(registerDto);
    return ResponseUtil.created(tokens, 'Admin registered successfully');
  }

  @Post('login')
  async login(@Body() loginDto: AdminLoginDto) {
    const tokens = await this.adminAuthService.login(loginDto);
    return ResponseUtil.success(
      tokens,
      'Admin login successful',
      HttpStatus.OK,
    );
  }

  @Post('refresh-token')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async refreshToken(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const { accessToken } = await this.adminAuthService.refreshToken(
      refreshTokenDto.refreshToken,
      req.user.sub,
    );
    return ResponseUtil.success(
      { accessToken },
      'Admin token refreshed successfully',
      HttpStatus.OK,
    );
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getProfile(@Request() req: AuthenticatedRequest) {
    const profile = await this.adminAuthService.getProfile(req.user.sub);
    return ResponseUtil.success(
      profile,
      'Admin profile retrieved successfully',
      HttpStatus.OK,
    );
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard, AdminGuard)
  logout() {
    // For JWT, logout is typically handled client-side by removing the token
    // Can implement token blacklisting here if needed
    return ResponseUtil.success(null, 'Admin logout successful', HttpStatus.OK);
  }
}
