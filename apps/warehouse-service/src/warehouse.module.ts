import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { CommonModule } from '../../../common/src/common.module';

// Controllers
import { WarehouseController } from './controllers/warehouse.controller';
import { WarehouseAuthController } from './controllers/warehouse-auth.controller';
import { WarehouseRoleController } from './controllers/warehouse-role.controller';
import { WarehousePermissionController } from './controllers/warehouse-permission.controller';
import { WarehouseUserController } from './controllers/warehouse-user.controller';

// Services
import { WarehouseService } from './services/warehouse.service';
import { WarehouseAuthService } from './services/warehouse-auth.service';
import { WarehouseRoleService } from './services/warehouse-role.service';
import { WarehousePermissionService } from './services/warehouse-permission.service';
import { WarehouseUserService } from './services/warehouse-user.service';

// Entities
import { Warehouse } from './entities/warehouse.entity';
import { WarehouseUser } from './entities/warehouse-user.entity';
import { WarehouseRole } from './entities/warehouse-role.entity';
import { WarehousePermission } from './entities/warehouse-permission.entity';
import { WarehouseRolePermission } from './entities/warehouse-role-permission.entity';

@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forFeature([
      Warehouse,
      WarehouseUser,
      WarehouseRole,
      WarehousePermission,
      WarehouseRolePermission,
    ]),
    CommonModule, // Provides CustomJwtService
  ],
  controllers: [
    WarehouseController,
    WarehouseAuthController,
    WarehouseRoleController,
    WarehousePermissionController,
    WarehouseUserController,
  ],
  providers: [
    WarehouseService,
    WarehouseAuthService,
    WarehouseRoleService,
    WarehousePermissionService,
    WarehouseUserService,
  ],
  exports: [
    WarehouseService,
    WarehouseAuthService,
    WarehouseRoleService,
    WarehousePermissionService,
    WarehouseUserService,
  ],
})
export class WarehouseModule {}
