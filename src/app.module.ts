import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import configuration from './config/configuration';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_INTERCEPTOR, APP_FILTER } from '@nestjs/core';
import { databaseConfig } from './database/database.config';
import { GatewayModule } from './gateway/gateway.module';
import { VendorProfileController } from './services/vendor/vendor-profile.controller';
import { VendorProfileModule } from './services/vendor/vendor-profile.module';
import { AuthModule } from './services/auth/auth.module';
import { AdminAuthModule } from './services/admin-auth/admin-auth.module';
import { WarehouseModule } from './services/warehouse/warehouse.module';
import { WarehouseAuthModule } from './services/warehouse-auth/warehouse-auth.module';
import { VendorStaffAuthModule } from './services/vendor-staff-auth/vendor-staff-auth.module';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: `.env`,
      load: [configuration],
    }),
    TypeOrmModule.forRootAsync(databaseConfig),
    GatewayModule,
    VendorProfileModule,
    AuthModule, // For SSO integration and OTP flow
    AdminAuthModule, // Admin authentication
    WarehouseModule, // Warehouse management
    WarehouseAuthModule, // Warehouse authentication
    VendorStaffAuthModule, // Vendor staff authentication
  ],
  controllers: [VendorProfileController], // Add vendor controller directly
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
  ],
})
export class AppModule {}
