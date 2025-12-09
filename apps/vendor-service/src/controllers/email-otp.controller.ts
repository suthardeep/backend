import {
  Controller,
  Post,
  Body,
  HttpCode,
  UseGuards,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { SsoJwtAuthGuard } from '../../../../common/src/guards/sso-jwt-auth.guard';
import { EmailOtpService } from '../services/email-otp.service';
import { SendEmailOtpDto, VerifyEmailOtpDto } from '../dto/email-otp.dto';
import type { Request as ExpressRequest } from 'express';

@ApiTags('Vendor - Email Verification')
@Controller('vendor/email')
export class EmailOtpController {
  constructor(private emailOtpService: EmailOtpService) {}

  @Post('send-otp')
  @UseGuards(SsoJwtAuthGuard)
  @ApiBearerAuth('bearerAuth')
  @HttpCode(200)
  @ApiOperation({ summary: 'Send OTP to vendor email (SSO Protected)' })
  @ApiResponse({
    status: 200,
    description: 'OTP sent successfully',
    schema: {
      example: {
        statusCode: 200,
        message: 'OTP sent to your email',
        data: { expiresIn: 600 },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - email invalid or rate limited',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - bearer token required',
  })
  async sendOtp(
    @Request() req: ExpressRequest & { user: { sub: string } },
    @Body() dto: SendEmailOtpDto,
  ) {
    const result = await this.emailOtpService.sendOtp(dto.email);
    return {
      statusCode: 200,
      message: 'OTP sent to your email',
      data: result,
    };
  }

  @Post('resend-otp')
  @UseGuards(SsoJwtAuthGuard)
  @ApiBearerAuth('bearerAuth')
  @HttpCode(200)
  @ApiOperation({ summary: 'Resend OTP to vendor email (SSO Protected)' })
  @ApiResponse({
    status: 200,
    description: 'OTP resent successfully',
    schema: {
      example: {
        statusCode: 200,
        message: 'OTP resent to your email',
        data: { expiresIn: 600 },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - email invalid or rate limited',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - bearer token required',
  })
  async resendOtp(
    @Request() req: ExpressRequest & { user: { sub: string } },
    @Body() dto: SendEmailOtpDto,
  ) {
    const result = await this.emailOtpService.sendOtp(dto.email);
    return {
      statusCode: 200,
      message: 'OTP resent to your email',
      data: result,
    };
  }

  @Post('verify-otp')
  @UseGuards(SsoJwtAuthGuard)
  @ApiBearerAuth('bearerAuth')
  @HttpCode(200)
  @ApiOperation({ summary: 'Verify OTP sent to vendor email (SSO Protected)' })
  @ApiResponse({
    status: 200,
    description: 'Email verified successfully',
    schema: {
      example: {
        statusCode: 200,
        message: 'Email verified successfully',
        data: { verified: true },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid or expired OTP',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - bearer token required',
  })
  @ApiResponse({
    status: 404,
    description: 'No OTP found for this email',
  })
  async verifyOtp(
    @Request() req: ExpressRequest & { user: { sub: string } },
    @Body() dto: VerifyEmailOtpDto,
  ) {
    const keycloakUserId = req.user.sub;
    await this.emailOtpService.verifyOtp(dto.email, dto.otp, keycloakUserId);
    return {
      statusCode: 200,
      message: 'Email verified successfully',
      data: { verified: true },
    };
  }
}
