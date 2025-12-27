import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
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
  ApiQuery,
} from '@nestjs/swagger';
import { WarehouseRoleService } from '../services/warehouse-role.service';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { WarehouseAdminGuard } from '../../../../common/src/guards/warehouse-admin.guard';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import { HttpExceptionFilter } from '../../../../common/src/filters';
import {
  CreateWarehouseRoleDto,
  UpdateWarehouseRoleDto,
} from '../dto/warehouse-role.dto';
import { PaginationQueryDto, PaginatedDataDto } from '../../../../common/src';
import { ResponseUtil } from '../../../../common/src/utils/response.util';
import { WarehouseRoleListItemDto } from '../dto/warehouse-role-response.dto';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';

@ApiTags('Warehouse Roles')
@ApiBearerAuth('bearerAuth')
@Controller('warehouse/roles')
@UseGuards(JwtAuthGuard, WarehouseAdminGuard)
@UseInterceptors(TransformInterceptor)
@UseFilters(HttpExceptionFilter)
export class WarehouseRoleController {
  constructor(private readonly warehouseRoleService: WarehouseRoleService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a new warehouse role (Warehouse Admin only)',
  })
  async create(
    @Body() dto: CreateWarehouseRoleDto,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.warehouseRoleService.createRole(
      dto.name,
      dto.modulePermissions,
      req.user.sub,
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a warehouse role (Warehouse Admin only)' })
  @ApiOkResponse({
    description: 'Updated warehouse role details',
  })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateWarehouseRoleDto,
  ) {
    return this.warehouseRoleService.updateRole(
      id,
      updateDto.name,
      updateDto.modulePermissions,
    );
  }

  @Get()
  @ApiOperation({
    summary:
      'List all warehouse roles with pagination and search (Warehouse Admin only)',
  })
  @ApiOkResponse({
    description: 'Paginated list of warehouse roles',
    type: PaginatedDataDto<WarehouseRoleListItemDto>,
  })
  async findAll(@Query() paginationQuery: PaginationQueryDto) {
    const { data, meta } = await this.warehouseRoleService.findAll(
      paginationQuery.page,
      paginationQuery.pageSize,
      paginationQuery.search,
    );
    return { data, meta };
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get warehouse role details (Warehouse Admin only)',
  })
  async findOne(@Param('id') id: string) {
    return this.warehouseRoleService.findOneDetail(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a warehouse role (Warehouse Admin only)' })
  async remove(@Param('id') id: string) {
    await this.warehouseRoleService.deleteRole(id);
    return { message: 'Role deleted successfully' };
  }
}
