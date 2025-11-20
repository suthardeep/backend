import { Module } from '@nestjs/common';
import { GatewayController } from './gateway.controller';
import { AuthModule } from '../services/auth/auth.module';
import { UserModule } from '../services/user/user.module';
import { AdminAuthModule } from '../services/admin-auth/admin-auth.module';
import { WarehouseModule } from '../services/warehouse/warehouse.module';
import { WarehouseAuthModule } from '../services/warehouse-auth/warehouse-auth.module';
import { VendorStaffAuthModule } from '../services/vendor-staff-auth/vendor-staff-auth.module';

@Module({
  imports: [
    AuthModule,
    UserModule,
    AdminAuthModule,
    WarehouseModule,
    WarehouseAuthModule,
    VendorStaffAuthModule,
  ],
  controllers: [GatewayController],
})
export class GatewayModule {}
