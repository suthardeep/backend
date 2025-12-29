import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonModule } from '../../../common/src/common.module';
import configuration from '../../../common/src/config/configuration';
import { databaseConfig } from '../../../common/src/database/database.config';

// Import and register service modules for monolith pattern
import { AuthModule } from '../../auth-service/src/auth.module';
import { CustomerModule } from '../../customer-service/src/customer.module';
import { VendorModule } from '../../vendor-service/src/vendor.module';
import { AdminModule } from '../../admin-service/src/admin.module';
import { WarehouseModule } from '../../warehouse-service/src/warehouse.module';
import { CategoryModule } from '../../category-service/src/category.module';
import { MediaModule } from '../../media/src/media.module';
import { ProductModule } from '../../products/src/product.module';
import { CmsModule } from '../../cms-service/src/cms.module';
import { CartModule } from '../../cart/src/cart.module';
import { AddressModule } from '../../address-service/src/address.module';

// Global providers
import { APP_FILTER } from '@nestjs/core';
import { HttpExceptionFilter } from '../../../common/src/filters/http-exception.filter';

@Module({
  imports: [
    // Global configuration
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),

    // Shared database connection
    TypeOrmModule.forRootAsync(databaseConfig),

    // Common module for shared services
    CommonModule,
    VendorModule,
    CustomerModule,
    AuthModule,
    AdminModule,
    WarehouseModule,
    CategoryModule,
    MediaModule,
    ProductModule,
    CmsModule,
    CartModule,
    AddressModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
  ],
})
export class GatewayModule {}
