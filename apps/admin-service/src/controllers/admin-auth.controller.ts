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
import { AdminAuthService } from '../services/admin-auth.service';
import { RegisterAdminDto } from '../dto/register-admin.dto';
import { AdminLoginDto } from '../dto/admin-login.dto';
import { RefreshTokenDto } from '../../../../common/src/dto/refresh-token.dto';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { AdminGuard } from '../../../../common/src/guards/admin.guard';
import { ResponseUtil } from '../../../../common/src/utils/response.util';
import { HttpExceptionFilter } from '../../../../common/src/filters';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';

@ApiTags('Admin Authentication')
@Controller('admin/auth')
@UseFilters(HttpExceptionFilter)
export class AdminAuthController {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  @Post('register')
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
  async register(
    @Body() registerDto: RegisterAdminDto,
  ): Promise<any> {
    try {
      const tokens = await this.adminAuthService.register(registerDto);
      return ResponseUtil.created(tokens, 'Admin registered successfully');
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(errorMessage);
    }
  }

  @Post('login')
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
  async login(
    @Body() loginDto: AdminLoginDto,
  ): Promise<any> {
    try {
      const tokens = await this.adminAuthService.login(loginDto);
      return ResponseUtil.success(
        tokens,
        'Admin login successful',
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
  @UseGuards(JwtAuthGuard, AdminGuard)
  async refreshToken(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<any> {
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
  @ApiBearerAuth()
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
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getProfile(
    @Request() req: AuthenticatedRequest,
  ): Promise<any> {
    const profile = await this.adminAuthService.getProfile(req.user.sub);
    return ResponseUtil.success(
      profile,
      'Admin profile retrieved successfully',
      HttpStatus.OK,
    );
  }

  @Post('logout')
  @ApiBearerAuth()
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
  @UseGuards(JwtAuthGuard, AdminGuard)
  logout(): any {
    // For JWT, logout is typically handled client-side by removing the token
    // Can implement token blacklisting here if needed
    return ResponseUtil.success(null, 'Admin logout successful', HttpStatus.OK);
  }
}
