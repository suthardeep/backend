import {
  Controller,
  Get,
  UseGuards,
  UseInterceptors,
  UseFilters,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiOkResponse,
} from '@nestjs/swagger';
import { WarehousePermissionService } from '../services/warehouse-permission.service';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { WarehouseAdminGuard } from '../../../../common/src/guards/warehouse-admin.guard';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import { HttpExceptionFilter } from '../../../../common/src/filters';
import { GroupedWarehousePermissionsDto } from '../dto/warehouse-permission-response.dto';

@ApiTags('Warehouse Permissions')
@ApiBearerAuth('bearerAuth')
@Controller('warehouse/permissions')
@UseGuards(JwtAuthGuard, WarehouseAdminGuard)
@UseInterceptors(TransformInterceptor)
@UseFilters(HttpExceptionFilter)
export class WarehousePermissionController {
  constructor(
    private readonly warehousePermissionService: WarehousePermissionService,
  ) {}

  @Get()
  @ApiOperation({
    summary:
      'Get all warehouse permissions grouped by module (Warehouse Admin only)',
  })
  @ApiOkResponse({
    description: 'List of permissions grouped by module',
    type: GroupedWarehousePermissionsDto,
  })
  async getAllPermissions() {
    const permissions =
      await this.warehousePermissionService.getAllPermissionsGroupedByModule();
    return { permissions };
  }
}
