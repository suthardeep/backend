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
import { AdminAuthService } from '../services/admin-auth.service';
import { RegisterAdminDto } from '../dto/register-admin.dto';
import { AdminLoginDto } from '../dto/admin-login.dto';
import { RefreshTokenDto } from '../../../../common/src/dto/refresh-token.dto';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { AdminGuard } from '../../../../common/src/guards/admin.guard';
import { HttpExceptionFilter } from '../../../../common/src/filters';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';

@ApiTags('Admin Authentication')
@Controller('admin/auth')
@UseFilters(HttpExceptionFilter)
export class AdminAuthController {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  @Post('register')
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({
    summary: 'Register new admin user',
    description: 'Creates a new admin user account with email and password',
  })
  @ApiBody({ type: RegisterAdminDto })
  @ApiResponse({
    status: 201,
    description: 'Admin registered successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - validation errors',
    schema: {
      example: {
        statusCode: 400,
        data: null,
        message: [
          'Email already exists',
          'Password must be at least 8 characters',
        ],
      },
    },
  })
  async register(@Body() registerDto: RegisterAdminDto): Promise<unknown> {
    return await this.adminAuthService.register(registerDto);
  }

  @Post('login')
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({
    summary: 'Admin user login',
    description: 'Authenticate admin user and return JWT tokens',
  })
  @ApiBody({ type: AdminLoginDto })
  @ApiResponse({
    status: 200,
    description: 'Admin login successful',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid credentials',
    schema: {
      example: {
        statusCode: 401,
        data: null,
        message: 'Invalid email or password',
      },
    },
  })
  async login(@Body() loginDto: AdminLoginDto): Promise<unknown> {
    return await this.adminAuthService.login(loginDto);
  }

  @Post('refresh-token')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiOperation({
    summary: 'Refresh access token',
    description: 'Generate new access token using refresh token',
  })
  @ApiBody({ type: RefreshTokenDto })
  @ApiResponse({
    status: 200,
    description: 'Token refreshed successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or expired refresh token',
  })
  async refreshToken(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<unknown> {
    const { accessToken } = await this.adminAuthService.refreshToken(
      refreshTokenDto.refreshToken,
      req.user.sub,
    );
    return { accessToken };
  }

  @Get('profile')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiOperation({
    summary: 'Get admin profile',
    description: 'Retrieve authenticated admin user profile information',
  })
  @ApiResponse({
    status: 200,
    description: 'Profile retrieved successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing token',
  })
  async getProfile(@Request() req: AuthenticatedRequest): Promise<unknown> {
    return await this.adminAuthService.getProfile(req.user.sub);
  }

  @Post('logout')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiOperation({
    summary: 'Admin logout',
    description: 'Logout admin user (client-side token removal)',
  })
  @ApiResponse({
    status: 200,
    description: 'Logout successful',
    schema: {
      example: {
        statusCode: 200,
        data: null,
        message: 'Admin logout successful',
      },
    },
  })
  logout(): Promise<unknown> {
    return Promise.resolve(null);
  }
}
