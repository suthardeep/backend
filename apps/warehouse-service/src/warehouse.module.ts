import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { CommonModule } from '../../../common/src/common.module';

// Controllers
import { WarehouseController } from './controllers/warehouse.controller';
import { WarehouseAuthController } from './controllers/warehouse-auth.controller';

// Services
import { WarehouseService } from './services/warehouse.service';
import { WarehouseAuthService } from './services/warehouse-auth.service';

// Entities
import { Warehouse } from './entities/warehouse.entity';
import { WarehouseUser } from './entities/warehouse-user.entity';
// TODO: Import AdminUser properly when cross-service integration is complete
// import { AdminUser } from '../../admin-service/src/entities/admin-user.entity';

@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forFeature([Warehouse, WarehouseUser]),
    CommonModule, // Provides CustomJwtService
  ],
  controllers: [WarehouseController, WarehouseAuthController],
  providers: [WarehouseService, WarehouseAuthService],
  exports: [WarehouseService, WarehouseAuthService],
})
export class WarehouseModule {}
