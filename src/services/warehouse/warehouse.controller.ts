import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Request,
  HttpStatus,
} from '@nestjs/common';
import { WarehouseService } from './warehouse.service';
import { CreateWarehouseDto } from './dto/create-warehouse.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AdminGuard } from '../../common/guards/admin.guard';
import { ResponseUtil } from '../../common/utils/response.util';
import { AuthenticatedRequest } from '../../common/types/auth.types';

@Controller('warehouse')
export class WarehouseController {
  constructor(private readonly warehouseService: WarehouseService) {}

  @Post()
  @UseGuards(JwtAuthGuard, AdminGuard)
  async createWarehouse(
    @Body() createDto: CreateWarehouseDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const warehouse = await this.warehouseService.createWarehouse(
      createDto,
      req.user.sub,
    );
    return ResponseUtil.created(warehouse, 'Warehouse created successfully');
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getWarehouse(@Param('id') id: string) {
    const warehouse = await this.warehouseService.getWarehouse(id);
    return ResponseUtil.success(
      warehouse,
      'Warehouse retrieved successfully',
      HttpStatus.OK,
    );
  }

  @Get()
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getAllWarehouses() {
    const warehouses = await this.warehouseService.getAllWarehouses();
    return ResponseUtil.success(
      warehouses,
      'Warehouses retrieved successfully',
      HttpStatus.OK,
    );
  }
}
