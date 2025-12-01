import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
  UseFilters,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { VendorAdminService } from '../services/vendor-admin.service';
import { RejectVendorDto } from '../dto/reject-vendor.dto';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { AdminGuard } from '../../../../common/src/guards/admin.guard';
import { ResponseUtil } from '../../../../common/src/utils/response.util';
import { HttpExceptionFilter } from '../../../../common/src/filters';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';

@ApiTags('Admin Vendor Management')
@Controller('admin/vendors')
@UseFilters(HttpExceptionFilter)
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
export class VendorAdminController {
  constructor(private readonly vendorAdminService: VendorAdminService) {}

  @Get()
  @ApiOperation({
    summary: 'Get all vendors with filters',
    description: 'Retrieve list of vendors with filtering and pagination',
  })
  @ApiQuery({
    name: 'verificationStatus',
    required: false,
    enum: ['pending', 'under_review', 'rejected', 'verified'],
    description: 'Filter by verification status',
  })
  @ApiQuery({
    name: 'onboardingStep',
    required: false,
    type: Number,
    minimum: 1,
    maximum: 5,
    description: 'Filter by onboarding step',
  })
  @ApiQuery({
    name: 'email',
    required: false,
    type: String,
    description: 'Search by email (partial match)',
  })
  @ApiQuery({
    name: 'businessName',
    required: false,
    type: String,
    description: 'Search by business name (partial match)',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    default: 1,
    description: 'Page number (1-indexed)',
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    default: 20,
    description: 'Number of records per page',
  })
  @ApiResponse({
    status: 200,
    description: 'Vendors fetched successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - admin access required',
  })
  async getVendors(
    @Query('verificationStatus') verificationStatus?: string,
    @Query('onboardingStep') onboardingStep?: string,
    @Query('email') email?: string,
    @Query('businessName') businessName?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ): Promise<unknown> {
    const currentPage = page ? parseInt(page, 10) : 1;
    const size = pageSize ? parseInt(pageSize, 10) : 20;
    const skip = (currentPage - 1) * size;

    const filters = {
      verificationStatus,
      onboardingStep: onboardingStep ? parseInt(onboardingStep, 10) : undefined,
      email,
      businessName,
      skip,
      take: size,
    };

    const result = await this.vendorAdminService.getVendors(filters);

    const meta = ResponseUtil.createPaginationMeta(
      currentPage,
      size,
      result.pagination.total,
    );

    return ResponseUtil.paginated(
      result.data,
      meta,
      'Vendors fetched successfully',
    );
  }

  @Get(':vendorId')
  @ApiOperation({
    summary: 'Get vendor details by ID',
    description:
      'Retrieve detailed information about a specific vendor including rejection history',
  })
  @ApiResponse({
    status: 200,
    description: 'Vendor details retrieved successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Vendor not found',
  })
  async getVendorById(@Param('vendorId') vendorId: string): Promise<unknown> {
    const vendor = await this.vendorAdminService.getVendorById(vendorId);
    return {
      message: 'Vendor details fetched successfully',
      ...vendor,
    };
  }

  @Patch(':vendorId/approve')
  @ApiOperation({
    summary: 'Approve vendor profile',
    description:
      'Admin approves vendor profile and sets verification status to verified',
  })
  @ApiResponse({
    status: 200,
    description: 'Vendor approved successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Cannot approve vendor - invalid state',
  })
  @ApiResponse({
    status: 404,
    description: 'Vendor not found',
  })
  async approveVendor(@Param('vendorId') vendorId: string): Promise<unknown> {
    const vendor = await this.vendorAdminService.approveVendor(vendorId);
    return {
      message: 'Vendor approved successfully',
      ...vendor,
    };
  }

  @Patch(':vendorId/reject')
  @ApiOperation({
    summary: 'Reject vendor profile',
    description:
      'Admin rejects vendor profile with specific step and reason. Vendor can then fix and resubmit.',
  })
  @ApiResponse({
    status: 200,
    description: 'Vendor rejected successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Cannot reject vendor - invalid state or parameters',
  })
  @ApiResponse({
    status: 404,
    description: 'Vendor not found',
  })
  async rejectVendor(
    @Param('vendorId') vendorId: string,
    @Body() rejectDto: RejectVendorDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<unknown> {
    rejectDto.vendorId = vendorId;
    const vendor = await this.vendorAdminService.rejectVendor(
      rejectDto,
      req.user.sub,
    );
    return {
      message: 'Vendor rejected successfully',
      ...vendor,
    };
  }
}
