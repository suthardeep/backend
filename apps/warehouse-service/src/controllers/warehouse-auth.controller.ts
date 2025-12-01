import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
  HttpStatus,
  UseFilters,
  BadRequestException,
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
import { RefreshTokenDto } from '../../../../common/src/dto/refresh-token.dto';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { AdminGuard } from '../../../../common/src/guards/admin.guard';
import { WarehouseGuard } from '../../../../common/src/guards/warehouse.guard';
import { ResponseUtil } from '../../../../common/src/utils/response.util';
import { HttpExceptionFilter } from '../../../../common/src/filters';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';
import { ApiResponseDto } from '../../../../common/src/dto/api-response.dto';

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
    type: ApiResponseDto,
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
  async register(
    @Body() createDto: CreateWarehouseUserDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<ApiResponseDto<unknown>> {
    try {
      const tokens = await this.warehouseAuthService.register(
        createDto,
        req.user.sub,
      );
      return ResponseUtil.created(
        tokens,
        'Warehouse user registered successfully',
      );
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(errorMessage);
    }
  }

  @Post('login')
  @ApiOperation({
    summary: 'Warehouse user login',
    description: 'Authenticate warehouse user and return JWT tokens',
  })
  @ApiBody({ type: WarehouseLoginDto })
  @ApiResponse({
    status: 200,
    description: 'Warehouse user login successful',
    type: ApiResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid credentials',
  })
  async login(
    @Body() loginDto: WarehouseLoginDto,
  ): Promise<ApiResponseDto<unknown>> {
    try {
      const tokens = await this.warehouseAuthService.login(loginDto);
      return ResponseUtil.success(
        tokens,
        'Warehouse user login successful',
        HttpStatus.OK,
      );
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(errorMessage);
    }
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
    type: ApiResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or expired refresh token',
  })
  @UseGuards(JwtAuthGuard, WarehouseGuard)
  async refreshToken(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<ApiResponseDto<unknown>> {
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
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get warehouse user profile',
    description: 'Retrieve authenticated warehouse user profile information',
  })
  @ApiResponse({
    status: 200,
    description: 'Warehouse user profile retrieved successfully',
    type: ApiResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing token',
  })
  @UseGuards(JwtAuthGuard, WarehouseGuard)
  async getProfile(
    @Request() req: AuthenticatedRequest,
  ): Promise<ApiResponseDto<unknown>> {
    const profile = await this.warehouseAuthService.getProfile(req.user.sub);
    return ResponseUtil.success(
      profile,
      'Warehouse user profile retrieved successfully',
      HttpStatus.OK,
    );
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
    schema: {
      example: {
        statusCode: 200,
        data: null,
        message: 'Warehouse user logout successful',
      },
    },
  })
  @UseGuards(JwtAuthGuard, WarehouseGuard)
  logout(): ApiResponseDto<null> {
    return ResponseUtil.success(
      null,
      'Warehouse user logout successful',
      HttpStatus.OK,
    );
  }
}
