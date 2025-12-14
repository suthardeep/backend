import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  HttpException,
  InternalServerErrorException,
  UnauthorizedException,
  HttpStatus,
  UseFilters,
  UseInterceptors,
  NotFoundException,
} from '@nestjs/common';
import { Request } from 'express';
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
import { CrossPlatformLoginDto } from '../dto/cross-platform-login.dto';
import { RefreshTokenDto } from '../../../../common/src/dto/refresh-token.dto';
import { SendOtpResponseDto } from '../dto/send-otp-response.dto';
import { VerifyOtpResponseDto } from '../dto/verify-otp-response.dto';
import { TokenResponseDto } from '../dto/token-response.dto';
import { AuthProfileResponseDto } from '../dto/auth-profile-response.dto';
import { CrossPlatformLoginResponseDto } from '../dto/cross-platform-login-response.dto';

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
  async sendOtp(@Body() dto: SendOtpDto): Promise<SendOtpResponseDto> {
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
  async verifyOtp(@Body() dto: VerifyOtpDto): Promise<VerifyOtpResponseDto> {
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
  async refreshToken(@Body() dto: RefreshTokenDto): Promise<TokenResponseDto> {
    return await this.authService.refreshToken(dto.refreshToken);
  }

  @Get('profile')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth('bearerAuth')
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
  async getAuthProfile(@Req() req: Request): Promise<AuthProfileResponseDto> {
    console.log('[AUTH PROFILE] Request started');

    const authHeader =
      (req.headers && (req.headers.authorization as string)) || '';

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Authorization header required');
    }

    try {
      console.log('[AUTH PROFILE] Getting profile from aavak-sso directly');

      const profile = await this.authService.getUserProfileFromSso(
        '',
        authHeader,
      );

      if (!profile) {
        throw new NotFoundException('Profile not found in SSO');
      }

      return profile;
    } catch (error: unknown) {
      console.error('[AUTH PROFILE] Error:', error);
      if (error instanceof HttpException) {
        throw error;
      }
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new InternalServerErrorException(
        'Failed to get auth profile: ' + message,
      );
    }
  }

  @Post('cross-platform-login')
  @ApiBody({
    schema: {
      example: {
        hashToken: 'abc123def456ghi789jkl012mno345pqr678stu901vwx234yz567',
        targetPlatform: 'aavak-invest',
        deviceId: 'device-12345',
      },
    },
  })
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({
    summary: 'Cross-platform login using hash token from source platform',
    description:
      'Allows users to login to a different platform using their hash token from the current platform. Source platform is automatically detected as the current platform (aavak-retail). Target platform defaults to aavak-invest if not specified.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Cross-platform login successful',
    schema: {
      example: {
        access_token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        refresh_token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        token_type: 'Bearer',
        expires_in: 3600,
        user: {
          id: 'user-123',
          phone: '+919876543210',
          platforms: [
            { platform: 'aavak-retail', role: 'user' },
            { platform: 'aavak-invest', role: 'user' },
          ],
        },
        message: 'Cross-platform login successful',
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid hash token or platform',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Hash token expired or invalid',
  })
  async crossPlatformLogin(
    @Body() dto: CrossPlatformLoginDto,
  ): Promise<CrossPlatformLoginResponseDto> {
    console.log(
      '🔍 [CROSS PLATFORM LOGIN] Request started for target platform:',
      dto.targetPlatform || 'aavak-invest',
    );

    // Set default target platform if not provided
    const targetPlatform = dto.targetPlatform || 'aavak-invest';

    // Source platform is always the current platform (aavak-retail)
    const sourceApp = 'aavak-retail';

    return await this.authService.crossPlatformLogin({
      hashToken: dto.hashToken,
      sourceApp,
      targetApp: targetPlatform,
      deviceId: dto.deviceId,
    });
  }
}
