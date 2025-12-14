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
import { VendorStaffAuthService } from '../services/vendor-staff-auth.service';
import { CreateVendorStaffDto } from '../dto/create-vendor-staff.dto';
import { VendorStaffLoginDto } from '../dto/vendor-staff-login.dto';
import {
  VendorStaffTokenResponseDto,
  RefreshTokenResponseDto,
} from '../dto/vendor-staff-token-response.dto';
import { VendorStaffProfileResponseDto } from '../dto/vendor-staff-profile-response.dto';
import { RefreshTokenDto } from '../../../../common/src/dto/refresh-token.dto';
import { VendorGuard } from '../../../../common/src/guards/vendor.guard';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { HttpExceptionFilter } from '../../../../common/src/filters';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';

@ApiTags('Vendor Staff Authentication')
@Controller('vendor/staff/auth')
@UseFilters(HttpExceptionFilter)
export class VendorStaffAuthController {
  constructor(
    private readonly vendorStaffAuthService: VendorStaffAuthService,
  ) {}

  @Post('register')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Register new vendor staff user',
    description: 'Creates a new vendor staff account (Vendor owner only)',
  })
  @ApiBody({ type: CreateVendorStaffDto })
  @ApiResponse({
    status: 201,
    description: 'Vendor staff registered successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - vendor access required',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - validation errors',
  })
  @UseGuards(JwtAuthGuard, VendorGuard)
  async register(
    @Body() createDto: CreateVendorStaffDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<VendorStaffTokenResponseDto> {
    const tokens = await this.vendorStaffAuthService.register(
      createDto,
      req.user.sub,
    );
    return tokens;
  }

  @Post('login')
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({
    summary: 'Vendor staff user login',
    description: 'Authenticate vendor staff user and return JWT tokens',
  })
  @ApiBody({ type: VendorStaffLoginDto })
  @ApiResponse({
    status: 200,
    description: 'Vendor staff login successful',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid credentials',
  })
  async login(
    @Body() loginDto: VendorStaffLoginDto,
  ): Promise<VendorStaffTokenResponseDto> {
    const tokens = await this.vendorStaffAuthService.login(loginDto);
    return tokens;
  }

  @Post('refresh-token')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Refresh vendor staff access token',
    description: 'Generate new access token using refresh token',
  })
  @ApiBody({ type: RefreshTokenDto })
  @ApiResponse({
    status: 200,
    description: 'Vendor staff token refreshed successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or expired refresh token',
  })
  @UseGuards(JwtAuthGuard, VendorGuard)
  async refreshToken(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<RefreshTokenResponseDto> {
    const { accessToken } = await this.vendorStaffAuthService.refreshToken(
      refreshTokenDto.refreshToken,
      req.user.sub,
    );
    return { accessToken };
  }

  @Get('profile')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get vendor staff profile',
    description: 'Retrieve authenticated vendor staff profile information',
  })
  @ApiResponse({
    status: 200,
    description: 'Vendor staff profile retrieved successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing token',
  })
  @UseGuards(JwtAuthGuard, VendorGuard)
  async getProfile(
    @Request() req: AuthenticatedRequest,
  ): Promise<VendorStaffProfileResponseDto> {
    const profile = await this.vendorStaffAuthService.getProfile(req.user.sub);
    return profile;
  }

  @Post('logout')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Vendor staff logout',
    description: 'Logout vendor staff user (client-side token removal)',
  })
  @ApiResponse({
    status: 200,
    description: 'Vendor staff logout successful',
    schema: {
      example: {
        statusCode: 200,
        data: null,
        message: 'Vendor staff logout successful',
      },
    },
  })
  @UseGuards(JwtAuthGuard, VendorGuard)
  logout(): unknown {
    return null;
  }
}
