import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
  HttpStatus,
} from '@nestjs/common';
import { WarehouseAuthService } from './warehouse-auth.service';
import { CreateWarehouseUserDto } from './dto/create-warehouse-user.dto';
import { WarehouseLoginDto } from './dto/warehouse-login.dto';
import { RefreshTokenDto } from '../admin-auth/dto/refresh-token.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AdminGuard } from '../../common/guards/admin.guard';
import { WarehouseGuard } from '../../common/guards/warehouse.guard';
import { ResponseUtil } from '../../common/utils/response.util';
import { AuthenticatedRequest } from '../../common/types/auth.types';

@Controller('warehouse-auth')
export class WarehouseAuthController {
  constructor(private readonly warehouseAuthService: WarehouseAuthService) {}

  @Post('register')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async register(
    @Body() createDto: CreateWarehouseUserDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const tokens = await this.warehouseAuthService.register(
      createDto,
      req.user.sub,
    );
    return ResponseUtil.created(
      tokens,
      'Warehouse user registered successfully',
    );
  }

  @Post('login')
  async login(@Body() loginDto: WarehouseLoginDto) {
    const tokens = await this.warehouseAuthService.login(loginDto);
    return ResponseUtil.success(
      tokens,
      'Warehouse user login successful',
      HttpStatus.OK,
    );
  }

  @Post('refresh-token')
  @UseGuards(JwtAuthGuard, WarehouseGuard)
  async refreshToken(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const { accessToken } = await this.warehouseAuthService.refreshToken(
      refreshTokenDto.refreshToken,
      req.user.sub,
    );
    return ResponseUtil.success(
      { accessToken },
      'Warehouse token refreshed successfully',
      HttpStatus.OK,
    );
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard, WarehouseGuard)
  async getProfile(@Request() req: AuthenticatedRequest) {
    const profile = await this.warehouseAuthService.getProfile(req.user.sub);
    return ResponseUtil.success(
      profile,
      'Warehouse user profile retrieved successfully',
      HttpStatus.OK,
    );
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard, WarehouseGuard)
  logout() {
    return ResponseUtil.success(
      null,
      'Warehouse user logout successful',
      HttpStatus.OK,
    );
  }
}
