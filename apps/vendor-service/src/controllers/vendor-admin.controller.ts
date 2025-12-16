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
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiOkResponse,
} from '@nestjs/swagger';
import { VendorAdminService } from '../services/vendor-admin.service';
import { RejectVendorDto } from '../dto/reject-vendor.dto';
import { Vendor } from '../entities/vendor.entity';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { AdminGuard } from '../../../../common/src/guards/admin.guard';
import { PermissionsGuard } from '../../../../common/src/guards/permissions.guard';
import { RequirePermissions } from '../../../../common/src/decorators/permissions.decorator';
import { Permission } from '../../../../common/src/enums/permissions.enum';
import { HttpExceptionFilter } from '../../../../common/src/filters';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';
import { PaginationQueryDto } from '../../../../common/src/dto/pagination-query.dto';
import { PaginatedDataDto } from '../../../../common/src/dto/api-response.dto';
import { ResponseUtil } from '../../../../common/src/utils/response.util';
import { VendorListSimpleItemDto } from '../dto/vendor-list-simple.dto';

@ApiTags('Admin Vendor Management')
@Controller('admin/vendors')
@UseFilters(HttpExceptionFilter)
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard, PermissionsGuard)
export class VendorAdminController {
  constructor(private readonly vendorAdminService: VendorAdminService) {}

  @Get()
  @UseInterceptors(TransformInterceptor)
  @RequirePermissions(Permission.ADMIN_MANAGE_VENDORS)
  @ApiOperation({
    summary: 'Get all vendors with filters',
    description:
      'Retrieve list of vendors with filtering and pagination (requires ADMIN_MANAGE_VENDORS permission)',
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
  ): Promise<{
    data: any[];
    pagination: { page: number; pageSize: number; total: number };
    message: string;
  }> {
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

    return {
      data: result.data,
      pagination: {
        page: currentPage,
        pageSize: size,
        total: result.pagination.total,
      },
      message: 'Vendors fetched successfully',
    };
  }

  @Get(':vendorId')
  @UseInterceptors(TransformInterceptor)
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
  async getVendorById(@Param('vendorId') vendorId: string): Promise<Vendor> {
    return this.vendorAdminService.getVendorById(vendorId);
  }

  @Patch(':vendorId/approve')
  @UseInterceptors(TransformInterceptor)
  @RequirePermissions(Permission.ADMIN_APPROVE_VENDOR)
  @ApiOperation({
    summary: 'Approve vendor profile',
    description:
      'Admin approves vendor profile and sets verification status to verified (requires ADMIN_APPROVE_VENDOR permission)',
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
  async approveVendor(@Param('vendorId') vendorId: string): Promise<Vendor> {
    return this.vendorAdminService.approveVendor(vendorId);
  }

  @Patch(':vendorId/reject')
  @UseInterceptors(TransformInterceptor)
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
  ): Promise<Vendor> {
    rejectDto.vendorId = vendorId;
    return this.vendorAdminService.rejectVendor(rejectDto, req.user.sub);
  }

  @Get('list')
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({
    summary: 'Get simple vendor list with pagination and search',
    description:
      'Returns paginated list of vendors with id, name, and email. Supports search by name or email.',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Search by vendor name or email',
  })
  @ApiOkResponse({
    description: 'Paginated list of vendors',
    type: PaginatedDataDto<VendorListSimpleItemDto>,
  })
  async getVendorsList(
    @Query() paginationQuery: PaginationQueryDto,
    @Query('search') search?: string,
  ) {
    const { data, meta } = await this.vendorAdminService.getVendorsListSimple(
      paginationQuery.page,
      paginationQuery.pageSize,
      search,
    );
    return ResponseUtil.paginated(data, meta);
  }
}
