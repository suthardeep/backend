import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { WarehouseAuthService } from './warehouse-auth.service';
import { CreateWarehouseUserDto } from './dto/create-warehouse-user.dto';
import { WarehouseLoginDto } from './dto/warehouse-login.dto';
import { RefreshTokenDto } from '../admin-auth/dto/refresh-token.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AdminGuard } from '../../common/guards/admin.guard';
import { WarehouseGuard } from '../../common/guards/warehouse.guard';

@Controller('warehouse-auth')
export class WarehouseAuthController {
  constructor(private readonly warehouseAuthService: WarehouseAuthService) {}

  @Post('register')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async register(@Body() createDto: CreateWarehouseUserDto, @Request() req) {
    const tokens = await this.warehouseAuthService.register(
      createDto,
      req.user.sub,
    );
    return {
      success: true,
      message: 'Warehouse user registered successfully',
      data: tokens,
    };
  }

  @Post('login')
  async login(@Body() loginDto: WarehouseLoginDto) {
    const tokens = await this.warehouseAuthService.login(loginDto);
    return {
      success: true,
      message: 'Login successful',
      data: tokens,
    };
  }

  @Post('refresh-token')
  @UseGuards(JwtAuthGuard, WarehouseGuard)
  async refreshToken(@Body() refreshTokenDto: RefreshTokenDto, @Request() req) {
    const { accessToken } = await this.warehouseAuthService.refreshToken(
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
  @UseGuards(JwtAuthGuard, WarehouseGuard)
  async getProfile(@Request() req) {
    const profile = await this.warehouseAuthService.getProfile(req.user.sub);
    return {
      success: true,
      data: profile,
    };
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard, WarehouseGuard)
  async logout() {
    return {
      success: true,
      message: 'Logout successful',
    };
  }
}
