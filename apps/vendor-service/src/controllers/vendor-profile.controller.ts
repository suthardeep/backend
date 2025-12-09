import {
  Controller,
  Get,
  Post,
  Body,
  BadRequestException,
  UseInterceptors,
  UseGuards,
  Request,
  UseFilters,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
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
import { VendorOnboardingResponse } from '../dto/vendor-profile-response.dto';
import { SsoJwtPayload } from '../../../../common/src/types/auth.types';
import { SsoJwtAuthGuard } from '../../../../common/src/guards/sso-jwt-auth.guard';
import * as jwt from 'jsonwebtoken';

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
  @UseGuards(SsoJwtAuthGuard)
  @ApiBearerAuth('bearerAuth')
  @ApiOperation({
    summary: 'Get vendor profile with completion status (JWT Protected)',
  })
  @ApiResponse({
    status: 200,
    description: 'Vendor profile retrieved successfully',
    type: VendorOnboardingResponse,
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
    @Request() req: ExpressRequest & { user: any },
  ): Promise<unknown> {
    const userId = (req.user as { sub: string }).sub; // Keycloak user ID from JWT
    const authHeader =
      (req.headers && (req.headers.authorization as string)) || '';

    // Get vendor profile with completion status (SSO + Local vendor data combined)
    return this.vendorProfileService.getVendorProfile(userId, authHeader);
  }

  @Post('profile')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth('bearerAuth')
  @ApiOperation({ summary: 'Create vendor profile (JWT Protected)' })
  @ApiBody({ type: CreateVendorProfileDto })
  @ApiResponse({
    status: 201,
    description: 'Vendor profile created successfully',
    type: VendorOnboardingResponse,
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
    @Request() req: ExpressRequest,
    @Body() dto: CreateVendorProfileDto,
  ): Promise<unknown> {
    const authHeader =
      (req.headers && (req.headers.authorization as string)) || '';
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Authorization header required');
    }

    const token = authHeader.substring(7);

    // Decode token to get user info (without validation for now)

    const decoded = jwt.decode(token);
    if (!decoded || typeof decoded !== 'object' || !('sub' in decoded)) {
      throw new BadRequestException('Invalid token format');
    }

    const tokenPayload = decoded as SsoJwtPayload;

    // Create vendor profile
    return this.vendorProfileService.createVendorProfile(
      tokenPayload.sub,
      dto,
      authHeader,
    );
  }

  @Post('business-details')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth('bearerAuth')
  @ApiOperation({
    summary: 'Add business details to vendor profile (Step 2) (JWT Protected)',
  })
  @ApiBody({ type: CreateBusinessDetailsDto })
  @ApiResponse({
    status: 200,
    description: 'Business details added successfully',
    type: VendorOnboardingResponse,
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
    @Request() req: ExpressRequest,
    @Body() dto: CreateBusinessDetailsDto,
  ): Promise<unknown> {
    const authHeader =
      (req.headers && (req.headers.authorization as string)) || '';
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Authorization header required');
    }

    const token = authHeader.substring(7);

    // Decode token to get user info (without validation for now)

    const decoded = jwt.decode(token);
    if (!decoded || typeof decoded !== 'object' || !('sub' in decoded)) {
      throw new BadRequestException('Invalid token format');
    }

    const tokenPayload = decoded as SsoJwtPayload;

    // Create business details
    return this.vendorProfileService.createBusinessDetails(
      tokenPayload.sub,
      dto,
      authHeader,
    );
  }

  @Post('brand-details')
  @UseInterceptors(TransformInterceptor)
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
    type: VendorOnboardingResponse,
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
    @Request() req: ExpressRequest,
    @Body() dto: CreateBrandDetailsDto,
  ): Promise<unknown> {
    const authHeader =
      (req.headers && (req.headers.authorization as string)) || '';
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Authorization header required');
    }

    const token = authHeader.substring(7);

    // Decode token to get user info (without validation for now)

    const decoded = jwt.decode(token);
    if (!decoded || typeof decoded !== 'object' || !('sub' in decoded)) {
      throw new BadRequestException('Invalid token format');
    }

    const tokenPayload = decoded as SsoJwtPayload;

    // Create brand details
    return this.vendorProfileService.createBrandDetails(
      tokenPayload.sub,
      dto,
      authHeader,
    );
  }

  @Post('bank-details')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth('bearerAuth')
  @ApiOperation({
    summary: 'Add bank details to vendor profile (Step 4) (JWT Protected)',
  })
  @ApiBody({ type: CreateBankDetailsDto })
  @ApiResponse({
    status: 200,
    description: 'Bank details added successfully',
    type: VendorOnboardingResponse,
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
    @Request() req: ExpressRequest,
    @Body() dto: CreateBankDetailsDto,
  ): Promise<unknown> {
    const authHeader =
      (req.headers && (req.headers.authorization as string)) || '';
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Authorization header required');
    }

    const token = authHeader.substring(7);

    // Decode token to get user info (without validation for now)

    const decoded = jwt.decode(token);
    if (!decoded || typeof decoded !== 'object' || !('sub' in decoded)) {
      throw new BadRequestException('Invalid token format');
    }

    const tokenPayload = decoded as SsoJwtPayload;

    // Create bank details
    return this.vendorProfileService.createBankDetails(
      tokenPayload.sub,
      dto,
      authHeader,
    );
  }

  @Post('submit-verification')
  @UseInterceptors(TransformInterceptor)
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
    @Request() req: ExpressRequest,
    @Body() dto: SubmitVerificationDto,
  ): Promise<unknown> {
    const authHeader =
      (req.headers && (req.headers.authorization as string)) || '';
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Authorization header required');
    }

    const token = authHeader.substring(7);

    // Decode token to get user info (without validation for now)

    const decoded = jwt.decode(token);
    if (!decoded || typeof decoded !== 'object' || !('sub' in decoded)) {
      throw new BadRequestException('Invalid token format');
    }

    const tokenPayload = decoded as SsoJwtPayload;

    // Submit for verification
    return this.vendorProfileService.submitForVerification(
      tokenPayload.sub,
      dto.notes,
      authHeader,
    );
  }
}
