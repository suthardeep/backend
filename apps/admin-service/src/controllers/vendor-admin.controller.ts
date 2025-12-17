import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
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
import { VendorAdminService } from '../services/vendor-admin.service';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';
import { ResponseUtil } from '../../../../common/src/utils/response.util';

/**
 * Admin endpoints for vendor management
 */
@ApiTags('Admin - Vendors')
@ApiBearerAuth('bearerAuth')
@Controller('admin/vendors')
@UseGuards(JwtAuthGuard, AdminGuard)
export class VendorAdminController {
  constructor(private readonly vendorAdminService: VendorAdminService) { }

  @Get()
  @ApiOperation({
    summary: 'List all vendors (Admin only)',
    description: 'Get paginated list of vendors with search and filters',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search by name, email, phone, business name',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filter by status',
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
    description: 'Page number',
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    description: 'Items per page',
  })
  @ApiResponse({
    status: 200,
    description: 'Vendor list retrieved successfully',
  })
  async listVendors(
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('verificationStatus') verificationStatus?: string,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
  ) {
    const result = await this.vendorAdminService.listVendors({
      search,
      status,
      verificationStatus,
      page,
      pageSize,
    });
    return ResponseUtil.paginated(result.data, result.meta);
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
    return this.vendorAdminService.getVendorProfile(id);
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
    @Body() body: { notes: string },
    @Request() req: AuthenticatedRequest,
  ) {
    const adminId = req.user.sub; // Admin ID from JWT
    return this.vendorAdminService.verifyVendor(id, adminId, body.notes);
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
    @Body() body: { reason: string; rejectedFields?: string[] },
    @Request() req: AuthenticatedRequest,
  ) {
    const adminId = req.user.sub; // Admin ID from JWT
    return this.vendorAdminService.rejectVendor(
      id,
      adminId,
      body.reason,
      body.rejectedFields,
    );
  }
}
