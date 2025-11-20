import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { WarehouseService } from './warehouse.service';
import { CreateWarehouseDto } from './dto/create-warehouse.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AdminGuard } from '../../common/guards/admin.guard';

@Controller('warehouse')
export class WarehouseController {
  constructor(private readonly warehouseService: WarehouseService) {}

  @Post()
  @UseGuards(JwtAuthGuard, AdminGuard)
  async createWarehouse(@Body() createDto: CreateWarehouseDto, @Request() req) {
    const warehouse = await this.warehouseService.createWarehouse(
      createDto,
      req.user.sub,
    );
    return {
      success: true,
      message: 'Warehouse created successfully',
      data: warehouse,
    };
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getWarehouse(@Param('id') id: string) {
    const warehouse = await this.warehouseService.getWarehouse(id);
    return {
      success: true,
      data: warehouse,
    };
  }

  @Get()
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getAllWarehouses() {
    const warehouses = await this.warehouseService.getAllWarehouses();
    return {
      success: true,
      data: warehouses,
    };
  }
}
