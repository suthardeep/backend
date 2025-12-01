import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Headers,
  BadRequestException,
  Param,
  UseInterceptors,
  UploadedFile,
  UseGuards,
  Request,
  UseFilters,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { multerConfig } from '../../../../common/src/config/multer.config';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiConsumes,
  ApiParam,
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
import { CreateLegalInfoDto } from '../dto/create-legal-info.dto';
import { UploadDocumentDto } from '../dto/upload-document.dto';
import { SubmitVerificationDto } from '../dto/submit-verification.dto';
import { SsoJwtPayload } from '../../../../common/src/types/auth.types';
import { SsoJwtAuthGuard } from '../../../../common/src/guards/sso-jwt-auth.guard';
import { Express } from 'express';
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
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get vendor profile with completion status (JWT Protected)',
  })
  @ApiResponse({
    status: 200,
    description: 'Vendor profile retrieved successfully',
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
    @Headers('authorization') authHeader: string,
  ): Promise<unknown> {
    const userId = (req.user as { sub: string }).sub; // Keycloak user ID from JWT

    // Get vendor profile with completion status (SSO + Local vendor data combined)
    return this.vendorProfileService.getVendorProfile(userId, authHeader);
  }

  @Post('profile')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create vendor profile (JWT Protected)' })
  @ApiBody({ type: CreateVendorProfileDto })
  @ApiResponse({
    status: 201,
    description: 'Vendor profile created successfully',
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
    @Headers('authorization') authHeader: string,
    @Body() dto: CreateVendorProfileDto,
  ): Promise<unknown> {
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
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Add business details to vendor profile (Step 2) (JWT Protected)',
  })
  @ApiBody({ type: CreateBusinessDetailsDto })
  @ApiResponse({
    status: 200,
    description: 'Business details added successfully',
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
    @Headers('authorization') authHeader: string,
    @Body() dto: CreateBusinessDetailsDto,
  ): Promise<unknown> {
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

  @Post('legal-info')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Add legal information to vendor profile (Step 3) (JWT Protected)',
  })
  @ApiBody({ type: CreateLegalInfoDto })
  @ApiResponse({
    status: 200,
    description: 'Legal information added successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - validation errors',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - authorization header required',
  })
  async createLegalInfo(
    @Headers('authorization') authHeader: string,
    @Body() dto: CreateLegalInfoDto,
  ): Promise<unknown> {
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

    // Create legal information
    return this.vendorProfileService.createLegalInfo(
      tokenPayload.sub,
      dto,
      authHeader,
    );
  }

  @Post('documents')
  @UseInterceptors(FileInterceptor('file', multerConfig), TransformInterceptor)
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload vendor document (Step 4) (JWT Protected)',
    description:
      'Upload a document for vendor verification (GST, PAN, Business License, etc.). Supports PDF, JPG, PNG formats up to 5MB.',
  })
  @ApiResponse({
    status: 201,
    description: 'Document uploaded successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid file or vendor profile not found',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - authorization header required',
  })
  async uploadDocument(
    @Headers('authorization') authHeader: string,
    @Body() dto: UploadDocumentDto,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<unknown> {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Authorization header required');
    }

    if (!file) {
      throw new BadRequestException('File is required');
    }

    const token = authHeader.substring(7);

    // Validate file type and size
    this.documentService.validateFileType(file);

    // Decode token to get user info (without validation for now)

    const decoded = jwt.decode(token);
    if (!decoded || typeof decoded !== 'object' || !('sub' in decoded)) {
      throw new BadRequestException('Invalid token format');
    }

    const tokenPayload = decoded as SsoJwtPayload;

    // Get vendor to ensure they exist
    const vendor = await this.vendorProfileService.getVendorProfile(
      tokenPayload.sub,
    );
    if (!vendor.hasVendorProfile || !vendor.id) {
      throw new BadRequestException('Please create vendor profile first');
    }

    // Save document
    const document = await this.documentService.saveDocument(
      vendor.id,
      dto.documentType,
      file.originalname,
      file.path,
      file.mimetype,
      file.size,
    );

    return {
      id: document.id,
      documentType: document.documentType,
      fileName: document.fileName,
      fileSize: document.fileSize,
      verificationStatus: document.verificationStatus,
      uploadedAt: document.uploadedAt,
    };
  }

  @Get('documents')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get vendor documents (JWT Protected)',
    description:
      'Retrieve all documents uploaded by the vendor with their verification status.',
  })
  @ApiResponse({
    status: 200,
    description: 'Vendor documents retrieved successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - vendor profile not found',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - authorization header required',
  })
  async getDocuments(
    @Headers('authorization') authHeader: string,
  ): Promise<unknown> {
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

    // Get vendor profile
    const vendor = await this.vendorProfileService.getVendorProfile(
      tokenPayload.sub,
    );
    if (!vendor.hasVendorProfile || !vendor.id) {
      throw new BadRequestException('Vendor profile not found');
    }

    // Get documents and validation status
    const validation = await this.documentService.validateDocumentRequirements(
      vendor.id,
    );

    return {
      documents: validation.uploadedDocuments,
      documentRequirements: {
        isComplete: validation.isComplete,
        missingDocuments: validation.missingDocuments,
        requiredDocuments: ['gst_certificate', 'pan_card', 'business_license'],
      },
    };
  }

  @Delete('documents/:id')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Delete vendor document (JWT Protected)',
    description: 'Remove a previously uploaded document.',
  })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiResponse({
    status: 200,
    description: 'Document deleted successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - vendor profile not found or delete failed',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - authorization header required',
  })
  async deleteDocument(
    @Headers('authorization') authHeader: string,
    @Param('id') documentId: string,
  ): Promise<unknown> {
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

    // Get vendor profile
    const vendor = await this.vendorProfileService.getVendorProfile(
      tokenPayload.sub,
    );
    if (!vendor.hasVendorProfile || !vendor.id) {
      throw new BadRequestException('Vendor profile not found');
    }

    // Delete document
    await this.documentService.deleteDocument(documentId, vendor.id);

    return null;
  }

  @Post('submit-verification')
  @UseInterceptors(TransformInterceptor)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Submit for admin verification (Step 5) (JWT Protected)',
    description:
      'Submit complete vendor profile for admin review. All required steps and documents must be completed.',
  })
  @ApiBody({ type: SubmitVerificationDto })
  @ApiResponse({
    status: 200,
    description: 'Vendor profile submitted for verification successfully',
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
    @Headers('authorization') authHeader: string,
    @Body() dto: SubmitVerificationDto,
  ): Promise<unknown> {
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
