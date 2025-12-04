import {
  Controller,
  Post,
  Get,
  Body,
  Headers,
  BadRequestException,
  HttpStatus,
  UseFilters,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiBody,
} from '@nestjs/swagger';
import { HttpExceptionFilter } from '../../../../common/src/filters';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import { AuthService } from '../services/auth.service';
import { AuthProfileService } from '../services/auth-profile.service';
import { SendOtpDto } from '../dto/send-otp.dto';
import { VerifyOtpDto } from '../dto/verify-otp.dto';
import { RefreshTokenDto } from '../../../../common/src/dto/refresh-token.dto';

@ApiTags('Authentication')
@Controller('auth')
@UseFilters(HttpExceptionFilter)
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly authProfileService: AuthProfileService,
  ) {}

  @Post('send-otp')
  @ApiBody({
    schema: {
      example: {
        phone: '+919999999999',
      },
    },
  })
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({
    summary: 'Send OTP to phone number for aavak-retail platform',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'OTP sent successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid phone number format',
  })
  async sendOtp(@Body() dto: SendOtpDto): Promise<unknown> {
    console.log('🔍 [SEND OTP] Request started for phone:', dto.phone);
    return await this.authService.sendOtp(dto);
  }

  @Post('verify-otp')
  @ApiBody({
    schema: {
      example: {
        phone: '+919876543210',
        otp: '123456',
      },
    },
  })
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({ summary: 'Verify OTP and get JWT tokens' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'OTP verified successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid OTP',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'OTP expired',
  })
  async verifyOtp(@Body() dto: VerifyOtpDto): Promise<unknown> {
    return await this.authService.verifyOtp(dto);
  }

  @Post('refresh-token')
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({ summary: 'Refresh access token using refresh token' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Token refreshed successfully',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Invalid refresh token',
  })
  async refreshToken(@Body() dto: RefreshTokenDto): Promise<unknown> {
    return await this.authService.refreshToken(dto.refreshToken);
  }

  @Get('profile')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get auth profile with Keycloak data only (JWT Protected)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Auth profile retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Missing authorization header',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Invalid token',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Profile not found',
  })
  async getAuthProfile(
    @Headers('authorization') authHeader: string,
  ): Promise<unknown> {
    console.log('🔍 [AUTH PROFILE] Request started');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Authorization header required');
    }

    try {
      console.log('[AUTH PROFILE] Getting profile from aavak-sso directly');

      const profile = (await this.authService.getUserProfileFromSso(
        '',
        authHeader,
      )) as Record<string, unknown>;

      if (!profile) {
        throw new BadRequestException('Profile not found in SSO');
      }

      return profile;
    } catch (error: unknown) {
      console.error('[AUTH PROFILE] Error:', error);
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException('Failed to get auth profile: ' + message);
    }
  }
}
