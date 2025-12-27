import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
  UseFilters,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import { WarehouseAuthService } from '../services/warehouse-auth.service';
import { CreateWarehouseUserDto } from '../dto/create-warehouse-user.dto';
import { WarehouseLoginDto } from '../dto/warehouse-login.dto';
import { WarehouseUserProfileResponseDto } from '../dto/warehouse-user-profile-response.dto';
import { RefreshTokenResponseDto } from '../dto/refresh-token-response.dto';
import { RefreshTokenDto } from '../../../../common/src/dto/refresh-token.dto';
import { TokenPair } from '../../../../common/src/types';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { AdminGuard } from '../../../../common/src/guards/admin.guard';
import { WarehouseGuard } from '../../../../common/src/guards/warehouse.guard';
import { HttpExceptionFilter } from '../../../../common/src/filters';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';

@ApiTags('Warehouse Authentication')
@Controller('warehouse/auth')
@UseFilters(HttpExceptionFilter)
export class WarehouseAuthController {
  constructor(private readonly warehouseAuthService: WarehouseAuthService) {}

  @Post('register')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Register new warehouse user',
    description: 'Creates a new warehouse user account (Admin only)',
  })
  @ApiBody({ type: CreateWarehouseUserDto })
  @ApiResponse({
    status: 201,
    description: 'Warehouse user registered successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - admin access required',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - validation errors',
  })
  @UseGuards(JwtAuthGuard, AdminGuard)
  @UseInterceptors(TransformInterceptor)
  async register(
    @Body() createDto: CreateWarehouseUserDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<TokenPair> {
    const tokens = await this.warehouseAuthService.register(
      createDto,
      req.user.sub,
    );
    return tokens;
  }

  @Post('login')
  @ApiOperation({
    summary: 'Warehouse user login',
    description: 'Authenticate warehouse user and return JWT tokens',
  })
  @ApiBody({
    type: WarehouseLoginDto,
    examples: {
      warehouseAdmin: {
        summary: 'Warehouse Admin',
        description: 'Default warehouse admin credentials for testing',
        value: {
          email: 'warehouse@aavak.com',
          password: 'Warehouse@123',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Warehouse user login successful',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid credentials',
  })
  @UseInterceptors(TransformInterceptor)
  async login(@Body() loginDto: WarehouseLoginDto): Promise<TokenPair> {
    const tokens = await this.warehouseAuthService.login(loginDto);
    return tokens;
  }

  @Post('refresh-token')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Refresh warehouse user access token',
    description: 'Generate new access token using refresh token',
  })
  @ApiBody({ type: RefreshTokenDto })
  @ApiResponse({
    status: 200,
    description: 'Warehouse token refreshed successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or expired refresh token',
  })
  @UseGuards(JwtAuthGuard, WarehouseGuard)
  @UseInterceptors(TransformInterceptor)
  async refreshToken(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<RefreshTokenResponseDto> {
    const { accessToken } = await this.warehouseAuthService.refreshToken(
      refreshTokenDto.refreshToken,
      req.user.sub,
    );
    return { accessToken };
  }

  @Get('profile')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get warehouse user profile',
    description: 'Retrieve authenticated warehouse user profile information',
  })
  @ApiResponse({
    status: 200,
    description: 'Warehouse user profile retrieved successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing token',
  })
  @UseGuards(JwtAuthGuard, WarehouseGuard)
  @UseInterceptors(TransformInterceptor)
  async getProfile(
    @Request() req: AuthenticatedRequest,
  ): Promise<WarehouseUserProfileResponseDto> {
    const profile = await this.warehouseAuthService.getProfile(req.user.sub);
    return profile;
  }

  @Post('logout')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Warehouse user logout',
    description: 'Logout warehouse user (client-side token removal)',
  })
  @ApiResponse({
    status: 200,
    description: 'Warehouse user logout successful',
  })
  @UseGuards(JwtAuthGuard, WarehouseGuard)
  @UseInterceptors(TransformInterceptor)
  logout(): unknown {
    return null;
  }
}
