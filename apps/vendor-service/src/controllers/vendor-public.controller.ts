import {
  Controller,
  Get,
  Query,
  UseGuards,
  UseInterceptors,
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
import { TransformInterceptor } from '../../../../common/src/interceptors/transform.interceptor';
import { VendorProfileService } from '../services/vendor-profile.service';

/**
 * Public vendor endpoints (authenticated)
 */
@ApiTags('Vendors')
@ApiBearerAuth('bearerAuth')
@Controller('vendors')
@UseGuards(JwtAuthGuard)
@UseInterceptors(TransformInterceptor)
export class VendorPublicController {
  constructor(private readonly vendorProfileService: VendorProfileService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'List all vendors',
    description: 'Get paginated list of vendors with search filter',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search by vendor name',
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
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              name: { type: 'string' },
              isActive: { type: 'boolean' },
            },
          },
        },
        meta: {
          type: 'object',
          properties: {
            currentPage: { type: 'number' },
            pageSize: { type: 'number' },
            totalPages: { type: 'number' },
            currentRows: { type: 'number' },
            totalRows: { type: 'number' },
            hasNextPage: { type: 'boolean' },
            hasPrevPage: { type: 'boolean' },
          },
        },
      },
    },
  })
  async listVendors(
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
  ) {
    const result = await this.vendorProfileService.listVendorsPublic({
      search,
      page,
      pageSize,
    });

    return result;
  }
}
