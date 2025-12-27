import {
  Controller,
  Post,
  Body,
  HttpCode,
  UseGuards,
  UseInterceptors,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { TransformInterceptor } from '../../../../common/src/interceptors/transform.interceptor';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';
import { EmailOtpService } from '../services/email-otp.service';
import { SendEmailOtpDto, VerifyEmailOtpDto } from '../dto/email-otp.dto';

@ApiTags('Vendor - Email Verification')
@Controller('vendor/email')
@UseInterceptors(TransformInterceptor)
export class EmailOtpController {
  constructor(private emailOtpService: EmailOtpService) {}

  @Post('send-otp')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearerAuth')
  @HttpCode(200)
  @ApiOperation({ summary: 'Send OTP to vendor email (JWT Protected)' })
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
    @Request() req: AuthenticatedRequest,
    @Body() dto: SendEmailOtpDto,
  ) {
    const result = await this.emailOtpService.sendOtp(dto.email);
    return {
      ...result,
      message: 'OTP sent to your email',
    };
  }

  @Post('resend-otp')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearerAuth')
  @HttpCode(200)
  @ApiOperation({ summary: 'Resend OTP to vendor email (JWT Protected)' })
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
    @Request() req: AuthenticatedRequest,
    @Body() dto: SendEmailOtpDto,
  ) {
    const result = await this.emailOtpService.sendOtp(dto.email);
    return {
      ...result,
      message: 'OTP resent to your email',
    };
  }

  @Post('verify-otp')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearerAuth')
  @HttpCode(200)
  @ApiOperation({ summary: 'Verify OTP sent to vendor email (JWT Protected)' })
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
    @Request() req: AuthenticatedRequest,
    @Body() dto: VerifyEmailOtpDto,
  ) {
    const userId = req.user.sub;
    await this.emailOtpService.verifyOtp(dto.email, dto.otp, userId);
    return {
      verified: true,
      message: 'Email verified successfully',
    };
  }
}
