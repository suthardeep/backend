import {
  Controller,
  Post,
  Get,
  Body,
  Headers,
  BadRequestException,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ResponseUtil } from '../../../../common/src/utils/response.util';
import { AuthService } from '../services/auth.service';
import { AuthProfileService } from '../services/auth-profile.service';
import { SendOtpDto } from '../dto/send-otp.dto';
import { VerifyOtpDto } from '../dto/verify-otp.dto';
import { RefreshTokenDto } from '../../../../common/src/dto/refresh-token.dto';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly authProfileService: AuthProfileService,
  ) {}

  @Post('send-otp')
  @ApiOperation({
    summary: 'Send OTP to phone number for aavak-retail platform',
  })
  async sendOtp(@Body() dto: SendOtpDto) {
    const result = await this.authService.sendOtp(dto);
    return ResponseUtil.success(
      result,
      'OTP sent successfully to mobile number',
      HttpStatus.OK,
    );
  }

  @Post('verify-otp')
  @ApiOperation({ summary: 'Verify OTP and get JWT tokens' })
  async verifyOtp(@Body() dto: VerifyOtpDto) {
    const result = await this.authService.verifyOtp(dto);
    return ResponseUtil.success(
      result,
      'OTP verified successfully. Authentication tokens generated.',
      HttpStatus.OK,
    );
  }

  @Post('refresh-token')
  @ApiOperation({ summary: 'Refresh access token using refresh token' })
  async refreshToken(@Body() dto: RefreshTokenDto) {
    const result = await this.authService.refreshToken(
      dto.refreshToken,
    );
    return ResponseUtil.success(
      result,
      'Token refreshed successfully',
      HttpStatus.OK,
    );
  }

  @Get('profile')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get auth profile with Keycloak data only (JWT Protected)',
  })
  async getAuthProfile(@Headers('authorization') authHeader: string) {
    console.log('🔍 [AUTH PROFILE] Request started');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Authorization header required');
    }

    try {
      console.log('[AUTH PROFILE] Getting profile from aavak-sso directly');

      // Directly call SSO service profile endpoint (it will validate the token)
      const profile = await this.authService.getUserProfileFromSso(
        '', // userId not needed since SSO will extract from token
        authHeader,
      );

      if (!profile) {
        throw new BadRequestException('Profile not found in SSO');
      }

      return ResponseUtil.success(
        profile,
        'Auth profile retrieved successfully',
        HttpStatus.OK,
      );
    } catch (error: unknown) {
      console.error('[AUTH PROFILE] Error:', error);
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException('Failed to get auth profile: ' + message);
    }
  }
}
