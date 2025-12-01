import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Request,
  HttpStatus,
  UseFilters,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
  ApiParam,
} from '@nestjs/swagger';
import { WarehouseService } from '../services/warehouse.service';
import { CreateWarehouseDto } from '../dto/create-warehouse.dto';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { AdminGuard } from '../../../../common/src/guards/admin.guard';
import { ResponseUtil } from '../../../../common/src/utils/response.util';
import { HttpExceptionFilter } from '../../../../common/src/filters';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';
import { ApiResponseDto } from '../../../../common/src/dto/api-response.dto';

@ApiTags('Warehouse Management')
@Controller('warehouse')
@UseFilters(HttpExceptionFilter)
export class WarehouseController {
  constructor(private readonly warehouseService: WarehouseService) {}

  @Post()
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Create warehouse',
    description: 'Create a new warehouse (Admin only)',
  })
  @ApiBody({ type: CreateWarehouseDto })
  @ApiResponse({
    status: 201,
    description: 'Warehouse created successfully',
    type: ApiResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - admin access required',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - validation errors',
  })
  @UseGuards(JwtAuthGuard, AdminGuard)
  async createWarehouse(
    @Body() createDto: CreateWarehouseDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<ApiResponseDto<unknown>> {
    const warehouse = await this.warehouseService.createWarehouse(
      createDto,
      req.user.sub,
    );
    return ResponseUtil.created(warehouse, 'Warehouse created successfully');
  }

  @Get(':id')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get warehouse by ID',
    description: 'Retrieve warehouse information by ID (Admin only)',
  })
  @ApiParam({ name: 'id', description: 'Warehouse ID' })
  @ApiResponse({
    status: 200,
    description: 'Warehouse retrieved successfully',
    type: ApiResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - admin access required',
  })
  @ApiResponse({
    status: 404,
    description: 'Warehouse not found',
  })
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getWarehouse(
    @Param('id') id: string,
  ): Promise<ApiResponseDto<unknown>> {
    const warehouse = await this.warehouseService.getWarehouse(id);
    return ResponseUtil.success(
      warehouse,
      'Warehouse retrieved successfully',
      HttpStatus.OK,
    );
  }

  @Get()
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get all warehouses',
    description: 'Retrieve list of all warehouses (Admin only)',
  })
  @ApiResponse({
    status: 200,
    description: 'Warehouses retrieved successfully',
    type: ApiResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - admin access required',
  })
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getAllWarehouses(): Promise<ApiResponseDto<unknown>> {
    const warehouses = await this.warehouseService.getAllWarehouses();
    return ResponseUtil.success(
      warehouses,
      'Warehouses retrieved successfully',
      HttpStatus.OK,
    );
  }
}
