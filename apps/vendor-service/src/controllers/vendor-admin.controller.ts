import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  Req,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { AdminGuard } from '../../../../common/src/guards/admin.guard';
import { TransformInterceptor } from '../../../../common/src/interceptors/transform.interceptor';
import { VendorProfileService } from '../services/vendor-profile.service';
import {
  VerifyVendorDto,
  RejectVendorDto,
} from '../dto/vendor-admin-action.dto';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';
import { PaginationQueryDto } from '../../../../common/src/dto/pagination-query.dto';

/**
 * Admin endpoints for vendor management
 * Protected by AdminGuard - only accessible by admin users
 */
@ApiTags('Admin - Vendors')
@ApiBearerAuth('bearerAuth')
@Controller('admin/vendors')
@UseGuards(JwtAuthGuard, AdminGuard)
@UseInterceptors(TransformInterceptor)
export class VendorAdminController {
  constructor(private readonly vendorProfileService: VendorProfileService) {}

  @Get()
  @ApiOperation({
    summary: 'List all vendors (Admin only)',
    description: 'Get paginated list of vendors with search and filters',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search by vendor name, email, or business name',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filter by status',
    enum: ['active', 'inactive'],
  })
  @ApiQuery({
    name: 'verificationStatus',
    required: false,
    description: 'Filter by verification status',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (default: 1)',
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    description: 'Items per page (default: 20, max: 100)',
  })
  @ApiResponse({
    status: 200,
    description: 'Vendor list retrieved successfully',
  })
  async listVendors(
    @Req() req: { query: Record<string, any> },
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('verificationStatus') verificationStatus?: string,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
  ) {
    // Hidden filters - not shown in Swagger but still functional
    const onboardingStep = req.query.onboardingStep
      ? Number(req.query.onboardingStep)
      : undefined;
    const dateFrom = req.query.dateFrom as string | undefined;
    const dateTo = req.query.dateTo as string | undefined;

    const result = await this.vendorProfileService.listVendors({
      search,
      status,
      verificationStatus,
      onboardingStep,
      dateFrom,
      dateTo,
      page,
      pageSize,
    });
    return result;
  }

  @Get('brands')
  @ApiOperation({
    summary: 'Search brands (Admin only)',
    description: 'Search all vendor brands with pagination',
  })
  @ApiResponse({
    status: 200,
    description: 'Brands retrieved successfully',
  })
  async searchBrands(@Query() query: PaginationQueryDto) {
    return this.vendorProfileService.searchBrands(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get vendor profile (Admin only)',
    description: 'Get detailed vendor profile by ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Vendor profile retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Vendor not found' })
  async getVendorProfile(@Param('id', ParseUUIDPipe) id: string) {
    return this.vendorProfileService.getVendorProfile(id);
  }

  @Patch(':id/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify vendor (Admin only)',
    description: 'Approve vendor after document verification',
  })
  @ApiResponse({ status: 200, description: 'Vendor verified successfully' })
  @ApiResponse({ status: 404, description: 'Vendor not found' })
  async verifyVendor(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VerifyVendorDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const adminId = req.user.sub;
    return this.vendorProfileService.verifyVendor(id, dto.adminNotes, adminId);
  }

  @Patch(':id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reject vendor (Admin only)',
    description: 'Reject vendor with reason and field-level feedback',
  })
  @ApiResponse({ status: 200, description: 'Vendor rejected successfully' })
  @ApiResponse({ status: 404, description: 'Vendor not found' })
  async rejectVendor(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectVendorDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const adminId = req.user.sub;
    return this.vendorProfileService.rejectVendor(
      id,
      dto.rejectionReason,
      adminId,
      dto.rejectedFields,
    );
  }
}
