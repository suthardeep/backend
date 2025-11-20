import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseConfig } from './database/database.config';
import { GatewayModule } from './gateway/gateway.module';
import { VendorProfileController } from './services/vendor/vendor-profile.controller';
import { VendorProfileModule } from './services/vendor/vendor-profile.module';
import { AuthModule } from './services/auth/auth.module';
import { AdminAuthModule } from './services/admin-auth/admin-auth.module';
import { WarehouseModule } from './services/warehouse/warehouse.module';
import { WarehouseAuthModule } from './services/warehouse-auth/warehouse-auth.module';
import { VendorStaffAuthModule } from './services/vendor-staff-auth/vendor-staff-auth.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRoot(databaseConfig),
    GatewayModule,
    VendorProfileModule,
    AuthModule, // For KeycloakService and Keycloak OTP flow
    AdminAuthModule, // Admin authentication
    WarehouseModule, // Warehouse management
    WarehouseAuthModule, // Warehouse authentication
    VendorStaffAuthModule, // Vendor staff authentication
  ],
  controllers: [VendorProfileController], // Add vendor controller directly
})
export class AppModule {}
