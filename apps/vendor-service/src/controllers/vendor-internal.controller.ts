import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiExcludeController } from '@nestjs/swagger';
import { VendorProfileService } from '../services/vendor-profile.service';

/**
 * Internal endpoints for service-to-service communication
 * No authentication required - these are called by other services
 * Excluded from Swagger documentation
 */
@ApiExcludeController()
@ApiTags('Internal - Vendor')
@Controller('internal/vendors')
export class VendorInternalController {
  constructor(private readonly vendorProfileService: VendorProfileService) { }

  @Get()
  @ApiOperation({
    summary: 'List vendors with filters (Internal)',
    description: 'Internal endpoint for service-to-service communication',
  })
  @ApiResponse({ status: 200, description: 'Vendor list retrieved' })
  async listVendors(
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('verificationStatus') verificationStatus?: string,
    @Query('onboardingStep') onboardingStep?: number,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
  ) {
    return this.vendorProfileService.listVendors({
      search,
      status,
      verificationStatus,
      onboardingStep,
      dateFrom,
      dateTo,
      page,
      pageSize,
    });
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get vendor profile (Internal)',
    description: 'Internal endpoint for service-to-service communication',
  })
  @ApiResponse({ status: 200, description: 'Vendor profile retrieved' })
  @ApiResponse({ status: 404, description: 'Vendor not found' })
  async getVendorProfile(@Param('id', ParseUUIDPipe) id: string) {
    return this.vendorProfileService.getVendorProfile(id);
  }

  @Patch(':id/verify')
  @ApiOperation({
    summary: 'Verify vendor (Internal)',
    description: 'Internal endpoint for admin service to verify vendor',
  })
  @ApiResponse({ status: 200, description: 'Vendor verified successfully' })
  @ApiResponse({ status: 404, description: 'Vendor not found' })
  async verifyVendor(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: { adminNotes: string; verifiedBy: string },
  ) {
    return this.vendorProfileService.verifyVendor(
      id,
      dto.adminNotes,
      dto.verifiedBy,
    );
  }

  @Patch(':id/reject')
  @ApiOperation({
    summary: 'Reject vendor (Internal)',
    description: 'Internal endpoint for admin service to reject vendor',
  })
  @ApiResponse({ status: 200, description: 'Vendor rejected successfully' })
  @ApiResponse({ status: 404, description: 'Vendor not found' })
  async rejectVendor(
    @Param('id', ParseUUIDPipe) id: string,
    @Body()
    dto: {
      rejectionReason: string;
      rejectedFields?: string[];
      rejectedBy: string;
    },
  ) {
    return this.vendorProfileService.rejectVendor(
      id,
      dto.rejectionReason,
      dto.rejectedBy,
      dto.rejectedFields,
    );
  }
}
