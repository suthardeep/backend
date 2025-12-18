import {
    Controller,
    Get,
    Patch,
    Param,
    Body,
    Query,
    UseGuards,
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
import { VendorProfileService } from '../services/vendor-profile.service';
import { ResponseUtil } from '../../../../common/src/utils/response.util';

/**
 * Admin endpoints for vendor management
 * Protected by AdminGuard - only accessible by admin users
 */
@ApiTags('Admin - Vendors')
@ApiBearerAuth('bearerAuth')
@Controller('admin/vendors')
@UseGuards(JwtAuthGuard, AdminGuard)
export class VendorAdminController {
    constructor(private readonly vendorProfileService: VendorProfileService) { }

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
        description: 'Filter by status (active/inactive)',
    })
    @ApiQuery({
        name: 'verificationStatus',
        required: false,
        description: 'Filter by verification status',
    })
    @ApiQuery({
        name: 'onboardingStep',
        required: false,
        type: Number,
        description: 'Filter by onboarding step',
    })
    @ApiQuery({
        name: 'dateFrom',
        required: false,
        description: 'Filter by creation date from (ISO format)',
    })
    @ApiQuery({
        name: 'dateTo',
        required: false,
        description: 'Filter by creation date to (ISO format)',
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
        @Query('search') search?: string,
        @Query('status') status?: string,
        @Query('verificationStatus') verificationStatus?: string,
        @Query('onboardingStep') onboardingStep?: number,
        @Query('dateFrom') dateFrom?: string,
        @Query('dateTo') dateTo?: string,
        @Query('page') page?: number,
        @Query('pageSize') pageSize?: number,
    ) {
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
        @Body() body: { adminNotes: string; verifiedBy: string },
    ) {
        return this.vendorProfileService.verifyVendor(
            id,
            body.adminNotes,
            body.verifiedBy,
        );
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
        @Body()
        body: {
            rejectionReason: string;
            rejectedFields?: string[];
            rejectedBy: string;
        },
    ) {
        return this.vendorProfileService.rejectVendor(
            id,
            body.rejectionReason,
            body.rejectedBy,
            body.rejectedFields,
        );
    }
}
