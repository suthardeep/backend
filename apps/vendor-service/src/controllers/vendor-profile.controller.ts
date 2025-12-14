import {
  Controller,
  Get,
  Post,
  Body,
  UseInterceptors,
  UseGuards,
  Request,
  UseFilters,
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
import { VendorProfileService } from '../services/vendor-profile.service';
import { DocumentService } from '../services/document.service';
import { SsoClientService } from '../../../../common/src/services/sso-client.service';
import { CreateVendorProfileDto } from '../dto/create-vendor-profile.dto';
import { CreateBusinessDetailsDto } from '../dto/create-business-details.dto';
import { CreateBrandDetailsDto } from '../dto/create-brand-details.dto';
import { CreateBankDetailsDto } from '../dto/create-bank-details.dto';
import { SubmitVerificationDto } from '../dto/submit-verification.dto';
import {
  VendorOnboardingResponse,
  VendorProfileResponseDto,
} from '../dto/vendor-profile-response.dto';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';

@ApiTags('Vendor Profile')
@Controller('vendor')
@UseFilters(HttpExceptionFilter)
export class VendorProfileController {
  constructor(
    private readonly vendorProfileService: VendorProfileService,
    private readonly documentService: DocumentService,
    private readonly ssoClientService: SsoClientService,
  ) {}

  @Get('profile')
  @UseInterceptors(TransformInterceptor)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearerAuth')
  @ApiOperation({
    summary: 'Get vendor profile with completion status (JWT Protected)',
  })
  @ApiResponse({
    status: 200,
    description: 'Vendor profile retrieved successfully',
    type: VendorProfileResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid token or vendor not found',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - authorization header required',
  })
  async getVendorProfile(
    @Request() req: AuthenticatedRequest,
  ): Promise<VendorProfileResponseDto> {
    const userId = req.user.sub; // User ID from validated JWT
    const authHeader =
      (req.headers && (req.headers.authorization as string)) || '';

    // Get vendor profile with completion status
    return this.vendorProfileService.getVendorProfile(userId, authHeader);
  }

  @Post('profile')
  @UseInterceptors(TransformInterceptor)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearerAuth')
  @ApiOperation({ summary: 'Create vendor profile (JWT Protected)' })
  @ApiBody({ type: CreateVendorProfileDto })
  @ApiResponse({
    status: 201,
    description: 'Vendor profile created successfully',
    type: VendorProfileResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - validation errors or failed to create profile',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - authorization header required',
  })
  async createVendorProfile(
    @Request() req: AuthenticatedRequest,
    @Body() dto: CreateVendorProfileDto,
  ): Promise<VendorProfileResponseDto> {
    const userId = req.user.sub; // User ID from validated JWT
    const authHeader =
      (req.headers && (req.headers.authorization as string)) || '';

    // Create vendor profile
    return this.vendorProfileService.createVendorProfile(
      userId,
      dto,
      authHeader,
    );
  }

  @Post('business-details')
  @UseInterceptors(TransformInterceptor)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearerAuth')
  @ApiOperation({
    summary: 'Add business details to vendor profile (Step 2) (JWT Protected)',
  })
  @ApiBody({ type: CreateBusinessDetailsDto })
  @ApiResponse({
    status: 200,
    description: 'Business details added successfully',
    type: VendorProfileResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - validation errors',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - authorization header required',
  })
  async createBusinessDetails(
    @Request() req: AuthenticatedRequest,
    @Body() dto: CreateBusinessDetailsDto,
  ): Promise<VendorProfileResponseDto> {
    const userId = req.user.sub; // User ID from validated JWT
    const authHeader =
      (req.headers && (req.headers.authorization as string)) || '';

    // Create business details
    return this.vendorProfileService.createBusinessDetails(
      userId,
      dto,
      authHeader,
    );
  }

  @Post('brand-details')
  @UseInterceptors(TransformInterceptor)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearerAuth')
  @ApiOperation({
    summary: 'Add brand details to vendor profile (Step 3) (JWT Protected)',
    description:
      'Add 1 or more brand details. Each brand needs name, nature of business, and categories.',
  })
  @ApiBody({ type: CreateBrandDetailsDto })
  @ApiResponse({
    status: 200,
    description: 'Brand details added successfully',
    type: VendorProfileResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - validation errors',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - authorization header required',
  })
  async createBrandDetails(
    @Request() req: AuthenticatedRequest,
    @Body() dto: CreateBrandDetailsDto,
  ): Promise<VendorProfileResponseDto> {
    const userId = req.user.sub; // User ID from validated JWT
    const authHeader =
      (req.headers && (req.headers.authorization as string)) || '';

    // Create brand details
    return this.vendorProfileService.createBrandDetails(
      userId,
      dto,
      authHeader,
    );
  }

  @Post('bank-details')
  @UseInterceptors(TransformInterceptor)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearerAuth')
  @ApiOperation({
    summary: 'Add bank details to vendor profile (Step 4) (JWT Protected)',
  })
  @ApiBody({ type: CreateBankDetailsDto })
  @ApiResponse({
    status: 200,
    description: 'Bank details added successfully',
    type: VendorProfileResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - validation errors',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - authorization header required',
  })
  async createBankDetails(
    @Request() req: AuthenticatedRequest,
    @Body() dto: CreateBankDetailsDto,
  ): Promise<VendorProfileResponseDto> {
    const userId = req.user.sub; // User ID from validated JWT
    const authHeader =
      (req.headers && (req.headers.authorization as string)) || '';

    // Create bank details
    return this.vendorProfileService.createBankDetails(userId, dto, authHeader);
  }

  @Post('submit-verification')
  @UseInterceptors(TransformInterceptor)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearerAuth')
  @ApiOperation({
    summary: 'Submit for admin verification (Step 5) (JWT Protected)',
    description:
      'Submit complete vendor profile for admin review. All required steps and documents must be completed.',
  })
  @ApiBody({ type: SubmitVerificationDto })
  @ApiResponse({
    status: 200,
    description: 'Vendor profile submitted for verification successfully',
    type: VendorOnboardingResponse,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - incomplete profile or submission failed',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - authorization header required',
  })
  async submitForVerification(
    @Request() req: AuthenticatedRequest,
    @Body() dto: SubmitVerificationDto,
  ): Promise<VendorProfileResponseDto> {
    const userId = req.user.sub; // User ID from validated JWT
    const authHeader =
      (req.headers && (req.headers.authorization as string)) || '';

    // Submit for verification
    return this.vendorProfileService.submitForVerification(
      userId,
      dto.notes,
      authHeader,
    );
  }
}
