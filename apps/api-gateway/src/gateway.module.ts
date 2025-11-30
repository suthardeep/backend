import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonModule } from '../../../common/src/common.module';
import configuration from '../../../common/src/config/configuration';
import { databaseConfig } from '../../../common/src/database/database.config';

// Import all service modules as internal modules (monolith mode)
import { VendorModule } from '../../vendor-service/src/vendor.module';
import { CustomerModule } from '../../customer-service/src/customer.module';
import { AuthModule } from '../../auth-service/src/auth.module';
import { AdminModule } from '../../admin-service/src/admin.module';
import { WarehouseModule } from '../../warehouse-service/src/warehouse.module';

// Global providers
import { APP_INTERCEPTOR, APP_FILTER } from '@nestjs/core';
import { ResponseInterceptor } from '../../../common/src/interceptors/response.interceptor';
import { HttpExceptionFilter } from '../../../common/src/filters/http-exception.filter';

@Module({
  imports: [
    // Global configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: `.env`,
      load: [configuration],
    }),

    // Shared database connection
    TypeOrmModule.forRootAsync(databaseConfig),

    // Common module for shared services
    CommonModule,

    // Import all service modules as internal modules (MONOLITH MODE)
    VendorModule, // /vendor/* routes
    CustomerModule, // /customer/* routes
    AuthModule, // /auth/* routes
    AdminModule, // /admin/* routes
    WarehouseModule, // /warehouse/* routes
  ],
  providers: [
    // Global interceptors and filters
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
export class GatewayModule {}
