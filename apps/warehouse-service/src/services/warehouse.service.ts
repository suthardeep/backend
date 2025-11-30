import {
  Injectable,
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Warehouse } from '../entities/warehouse.entity';
// TODO: Import AdminUser properly when cross-service integration is complete
// import { AdminUser } from '../../admin-service/src/entities/admin-user.entity';
import { CreateWarehouseDto } from '../dto/create-warehouse.dto';
import { WarehouseResponseDto } from '../dto/warehouse-response.dto';

@Injectable()
export class WarehouseService {
  constructor(
    @InjectRepository(Warehouse)
    private readonly warehouseRepository: Repository<Warehouse>,
    // TODO: Add AdminUser repository when cross-service integration is complete
    // @InjectRepository(AdminUser)
    // private readonly adminUserRepository: Repository<AdminUser>,
  ) {}

  async createWarehouse(
    createDto: CreateWarehouseDto,
    adminId: string,
  ): Promise<WarehouseResponseDto> {
    // TODO: Add admin verification when cross-service integration is complete
    // Verify admin exists
    // const admin = await this.adminUserRepository.findOne({
    //   where: { id: adminId },
    // });

    // if (!admin) {
    //   throw new NotFoundException('Admin not found');
    // }

    // if (!admin.isActive) {
    //   throw new ForbiddenException('Admin account is inactive');
    // }

    // Check if warehouse with this name already exists
    const existingWarehouse = await this.warehouseRepository.findOne({
      where: { name: createDto.name },
    });

    if (existingWarehouse) {
      throw new ConflictException('Warehouse with this name already exists');
    }

    // Create warehouse
    const warehouse = this.warehouseRepository.create({
      ...createDto,
      createdByAdminId: adminId,
      isActive: true,
    });

    const savedWarehouse = await this.warehouseRepository.save(warehouse);

    return {
      id: savedWarehouse.id,
      name: savedWarehouse.name,
      code: savedWarehouse.code,
      address: savedWarehouse.address,
      phone: savedWarehouse.phone,
      email: savedWarehouse.email,
      isActive: savedWarehouse.isActive,
      createdByAdminId: savedWarehouse.createdByAdminId,
      createdAt: savedWarehouse.createdAt,
      updatedAt: savedWarehouse.updatedAt,
    };
  }

  async getWarehouse(warehouseId: string): Promise<WarehouseResponseDto> {
    const warehouse = await this.warehouseRepository.findOne({
      where: { id: warehouseId },
    });

    if (!warehouse) {
      throw new NotFoundException('Warehouse not found');
    }

    return {
      id: warehouse.id,
      name: warehouse.name,
      code: warehouse.code,
      address: warehouse.address,
      phone: warehouse.phone,
      email: warehouse.email,
      isActive: warehouse.isActive,
      createdByAdminId: warehouse.createdByAdminId,
      createdAt: warehouse.createdAt,
      updatedAt: warehouse.updatedAt,
    };
  }

  async getAllWarehouses(): Promise<WarehouseResponseDto[]> {
    const warehouses = await this.warehouseRepository.find({
      order: { createdAt: 'DESC' },
    });

    return warehouses.map((warehouse) => ({
      id: warehouse.id,
      name: warehouse.name,
      code: warehouse.code,
      address: warehouse.address,
      phone: warehouse.phone,
      email: warehouse.email,
      isActive: warehouse.isActive,
      createdByAdminId: warehouse.createdByAdminId,
      createdAt: warehouse.createdAt,
      updatedAt: warehouse.updatedAt,
    }));
  }
}
