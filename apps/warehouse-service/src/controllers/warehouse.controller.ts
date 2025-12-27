import { Controller, UseFilters } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { HttpExceptionFilter } from '../../../../common/src/filters';

@ApiTags('Warehouse Management')
@Controller('warehouse')
@UseFilters(HttpExceptionFilter)
export class WarehouseController {
  // Warehouse CRUD operations are managed by Admin Service
  // This controller is reserved for warehouse-specific operations only
}
