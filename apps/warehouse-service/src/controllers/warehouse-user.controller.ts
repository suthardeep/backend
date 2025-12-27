import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UseFilters,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiOkResponse,
} from '@nestjs/swagger';
import { WarehouseUserService } from '../services/warehouse-user.service';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { WarehouseAdminGuard } from '../../../../common/src/guards/warehouse-admin.guard';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import { HttpExceptionFilter } from '../../../../common/src/filters';
import { CreateWarehouseStaffDto } from '../dto/create-warehouse-staff.dto';
import { UpdateWarehouseStaffDto } from '../dto/update-warehouse-staff.dto';
import { PaginationQueryDto, PaginatedDataDto } from '../../../../common/src';
import { ResponseUtil } from '../../../../common/src/utils/response.util';
import { WarehouseStaffListItemDto } from '../dto/warehouse-staff-response.dto';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';

@ApiTags('Warehouse Staff')
@ApiBearerAuth('bearerAuth')
@Controller('warehouse/staff')
@UseGuards(JwtAuthGuard, WarehouseAdminGuard)
@UseInterceptors(TransformInterceptor)
@UseFilters(HttpExceptionFilter)
export class WarehouseUserController {
  constructor(private readonly warehouseUserService: WarehouseUserService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a new warehouse staff (Warehouse Admin only)',
  })
  async create(
    @Body() dto: CreateWarehouseStaffDto,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.warehouseUserService.createWarehouseStaff(dto, req.user.sub);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a warehouse staff (Warehouse Admin only)' })
  @ApiOkResponse({
    description: 'Updated warehouse staff details',
  })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateWarehouseStaffDto,
  ) {
    return this.warehouseUserService.updateWarehouseStaff(id, updateDto);
  }

  @Get()
  @ApiOperation({
    summary:
      'List all warehouse staff with pagination and search (Warehouse Admin only)',
  })
  @ApiOkResponse({
    description: 'Paginated list of warehouse staff',
    type: PaginatedDataDto<WarehouseStaffListItemDto>,
  })
  async findAll(@Query() paginationQuery: PaginationQueryDto) {
    const { data, meta } = await this.warehouseUserService.findAll(
      paginationQuery.page,
      paginationQuery.pageSize,
      paginationQuery.search,
    );
    return { data, meta };
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get warehouse staff details (Warehouse Admin only)',
  })
  async findOne(@Param('id') id: string) {
    return this.warehouseUserService.findOne(id);
  }
}
