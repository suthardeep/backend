import {
  Controller,
  Post,
  Body,
  HttpCode,
  UseInterceptors,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { TransformInterceptor } from '../../../../common/src/interceptors/transform.interceptor';
import { VendorAuthService } from '../services/vendor-auth.service';
import {
  VendorVerifyOtpDto,
  RefreshTokenDto,
} from '../dto/vendor-verify-otp.dto';
import { TokenPair } from '../../../../common/src/types';

@ApiTags('Vendor - Authentication')
@Controller('vendor/auth')
@UseInterceptors(TransformInterceptor)
export class VendorAuthController {
  constructor(private readonly vendorAuthService: VendorAuthService) {}

  @Post('verify-otp')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Verify OTP and get custom JWT tokens',
    description:
      'Verifies OTP with SSO service. If vendor exists, returns tokens. If not, creates vendor and returns tokens.',
  })
  @ApiBody({ type: VendorVerifyOtpDto })
  @ApiResponse({
    status: 200,
    description: 'OTP verified successfully, tokens returned',
    schema: {
      example: {
        accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid OTP',
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
  })
  async verifyOtp(@Body() dto: VendorVerifyOtpDto): Promise<TokenPair> {
    return this.vendorAuthService.verifyOtp(dto);
  }

  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Refresh access token',
    description: 'Generate new access token using refresh token',
  })
  @ApiBody({ type: RefreshTokenDto })
  @ApiResponse({
    status: 200,
    description: 'Access token refreshed successfully',
    schema: {
      example: {
        accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid refresh token',
  })
  @ApiResponse({
    status: 404,
    description: 'Vendor not found',
  })
  async refreshToken(
    @Body() dto: RefreshTokenDto,
  ): Promise<{ accessToken: string }> {
    return this.vendorAuthService.refreshToken(dto.refreshToken);
  }
}
