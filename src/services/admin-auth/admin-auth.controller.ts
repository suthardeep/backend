import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AdminAuthService } from './admin-auth.service';
import { RegisterAdminDto } from './dto/register-admin.dto';
import { AdminLoginDto } from './dto/admin-login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AdminGuard } from '../../common/guards/admin.guard';

@Controller('admin-auth')
export class AdminAuthController {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  @Post('register')
  async register(@Body() registerDto: RegisterAdminDto) {
    const tokens = await this.adminAuthService.register(registerDto);
    return {
      success: true,
      message: 'Admin registered successfully',
      data: tokens,
    };
  }

  @Post('login')
  async login(@Body() loginDto: AdminLoginDto) {
    const tokens = await this.adminAuthService.login(loginDto);
    return {
      success: true,
      message: 'Login successful',
      data: tokens,
    };
  }

  @Post('refresh-token')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async refreshToken(@Body() refreshTokenDto: RefreshTokenDto, @Request() req) {
    const { accessToken } = await this.adminAuthService.refreshToken(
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
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getProfile(@Request() req) {
    const profile = await this.adminAuthService.getProfile(req.user.sub);
    return {
      success: true,
      data: profile,
    };
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async logout() {
    // For JWT, logout is typically handled client-side by removing the token
    // Can implement token blacklisting here if needed
    return {
      success: true,
      message: 'Logout successful',
    };
  }
}
