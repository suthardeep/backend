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
import { AuthTokenResponseDto } from '../dto/auth-token-response.dto';
import { AdminProfileResponseDto } from '../dto/admin-profile-response.dto';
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
    description:
      'Creates a new admin user account with email and password. Returns JWT access and refresh tokens.',
  })
  @ApiBody({ type: RegisterAdminDto })
  @ApiResponse({
    status: 201,
    description: 'Admin registered successfully',
    type: AuthTokenResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - validation errors',
    schema: {
      example: {
        statusCode: 400,
        data: null,
        message: [
          'Admin with this email already exists',
          'Password must be at least 8 characters',
        ],
      },
    },
  })
  @ApiResponse({
    status: 409,
    description: 'Conflict - email already exists',
    schema: {
      example: {
        statusCode: 409,
        data: null,
        message: 'Admin with this email already exists',
      },
    },
  })
  async register(
    @Body() registerDto: RegisterAdminDto,
  ): Promise<AuthTokenResponseDto> {
    return await this.adminAuthService.register(registerDto);
  }

  @Post('login')
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({
    summary: 'Admin user login',
    description:
      'Authenticate admin user with email and password. Returns JWT access and refresh tokens with embedded permissions.',
  })
  @ApiBody({ type: AdminLoginDto })
  @ApiResponse({
    status: 200,
    description: 'Admin login successful',
    type: AuthTokenResponseDto,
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
  async login(@Body() loginDto: AdminLoginDto): Promise<AuthTokenResponseDto> {
    return await this.adminAuthService.login(loginDto);
  }

  @Post('refresh-token')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth('bearerAuth')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiOperation({
    summary: 'Refresh access token',
    description:
      'Generate new access token using refresh token. Requires valid JWT authentication.',
  })
  @ApiBody({ type: RefreshTokenDto })
  @ApiResponse({
    status: 200,
    description: 'Token refreshed successfully',
    schema: {
      example: {
        statusCode: 200,
        data: {
          accessToken:
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjNlNDU2Ny1lODliLTEyZDMtYTQ1Ni00MjY2MTQxNzQwMDAiLCJlbWFpbCI6ImFkbWluQGFhdmFrLmNvbSIsInR5cGUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsImF1dGhfc291cmNlIjoibG9jYWwiLCJwZXJtaXNzaW9ucyI6WyJhZG1pbi5tYW5hZ2VfdmVuZG9ycyJdLCJpYXQiOjE3MzQwMDAwMDAsImV4cCI6MTczNDAwMzYwMCwiaXNzIjoiYWF2YWstYmFja2VuZCJ9',
        },
        message: 'Success',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or expired refresh token',
  })
  async refreshToken(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<{ accessToken: string }> {
    const { accessToken } = await this.adminAuthService.refreshToken(
      refreshTokenDto.refreshToken,
      req.user.sub,
    );
    return { accessToken };
  }

  @Get('profile')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth('bearerAuth')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiOperation({
    summary: 'Get admin profile',
    description:
      'Retrieve authenticated admin user profile information. Requires valid JWT token with admin type.',
  })
  @ApiResponse({
    status: 200,
    description: 'Profile retrieved successfully',
    type: AdminProfileResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing token',
  })
  @ApiResponse({
    status: 404,
    description: 'Admin not found',
  })
  async getProfile(
    @Request() req: AuthenticatedRequest,
  ): Promise<AdminProfileResponseDto> {
    return await this.adminAuthService.getProfile(req.user.sub);
  }

  @Post('logout')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth('bearerAuth')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiOperation({
    summary: 'Admin logout',
    description:
      'Logout admin user. Since JWTs are stateless, this is a client-side operation. Client should remove tokens from storage.',
  })
  @ApiResponse({
    status: 200,
    description: 'Logout successful',
    schema: {
      example: {
        statusCode: 200,
        data: null,
        message: 'Admin logout successful. Please remove tokens from client.',
      },
    },
  })
  logout(): Promise<null> {
    return Promise.resolve(null);
  }
}
