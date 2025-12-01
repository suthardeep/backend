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
import { VendorStaffAuthService } from '../services/vendor-staff-auth.service';
import { CreateVendorStaffDto } from '../dto/create-vendor-staff.dto';
import { VendorStaffLoginDto } from '../dto/vendor-staff-login.dto';
import { RefreshTokenDto } from '../../../../common/src/dto/refresh-token.dto';
import { VendorStaffGuard } from '../../../../common/src/guards/vendor-staff.guard';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { ResponseUtil } from '../../../../common/src/utils/response.util';
import { HttpExceptionFilter } from '../../../../common/src/filters';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';

@ApiTags('Vendor Staff Authentication')
@Controller('vendor/staff/auth')
@UseFilters(HttpExceptionFilter)
export class VendorStaffAuthController {
  constructor(
    private readonly vendorStaffAuthService: VendorStaffAuthService,
  ) {}

  @Post('register')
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
  @UseGuards(JwtAuthGuard, VendorStaffGuard)
  async register(
    @Body() createDto: CreateVendorStaffDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<any> {
    try {
      const tokens = await this.vendorStaffAuthService.register(
        createDto,
        req.user.sub,
      );

      return ResponseUtil.created(
        tokens,
        'Vendor staff registered successfully',
      );
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(errorMessage);
    }
  }

  @Post('login')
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
  ): Promise<any> {
    try {
      const tokens = await this.vendorStaffAuthService.login(loginDto);
      return ResponseUtil.success(
        tokens,
        'Vendor staff login successful',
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
  @UseGuards(JwtAuthGuard, VendorStaffGuard)
  async refreshToken(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<any> {
    const { accessToken } = await this.vendorStaffAuthService.refreshToken(
      refreshTokenDto.refreshToken,
      req.user.sub,
    );
    return ResponseUtil.success(
      { accessToken },
      'Vendor staff token refreshed successfully',
      HttpStatus.OK,
    );
  }

  @Get('profile')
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
  @UseGuards(JwtAuthGuard, VendorStaffGuard)
  async getProfile(
    @Request() req: AuthenticatedRequest,
  ): Promise<any> {
    const profile = await this.vendorStaffAuthService.getProfile(req.user.sub);
    return ResponseUtil.success(
      profile,
      'Vendor staff profile retrieved successfully',
      HttpStatus.OK,
    );
  }

  @Post('logout')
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
  @UseGuards(JwtAuthGuard, VendorStaffGuard)
  logout(): any {
    return ResponseUtil.success(
      null,
      'Vendor staff logout successful',
      HttpStatus.OK,
    );
  }
}
