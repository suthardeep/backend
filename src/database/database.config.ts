import {
  TypeOrmModuleOptions,
  TypeOrmModuleAsyncOptions,
} from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { DataSourceOptions } from 'typeorm';
import { AavakUser } from './core/entities/aavak-user.entity';
import { OtpVerification } from './auth/entities/otp-verification.entity';
import { Customer } from './customer/entities/customer.entity';
import { Vendor } from './vendor/entities/vendor.entity';
import { VendorDocument } from './vendor/entities/vendor-document.entity';
import { VendorStaff } from './vendor/entities/vendor-staff.entity';
import { AdminUser } from './admin/entities/admin-user.entity';
import { Warehouse } from './warehouse/entities/warehouse.entity';
import { WarehouseUser } from './warehouse/entities/warehouse-user.entity';

const entities = [
  AavakUser,
  OtpVerification,
  Customer,
  Vendor,
  VendorDocument,
  VendorStaff,
  AdminUser,
  Warehouse,
  WarehouseUser,
];

export const databaseConfig: TypeOrmModuleAsyncOptions = {
  inject: [ConfigService],
  useFactory: (configService: ConfigService): TypeOrmModuleOptions => ({
    type: 'mysql',
    host: configService.get<string>('database.host'),
    port: configService.get<number>('database.port'),
    username: configService.get<string>('database.username'),
    password: configService.get<string>('database.password'),
    database: configService.get<string>('database.database'),
    entities,
    synchronize: configService.get<boolean>('database.synchronize'),
    logging: configService.get<boolean>('database.logging'),
  }),
};

export const dataSourceConfig: DataSourceOptions = {
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  username: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_DATABASE || 'aavak_v2',
  entities,
  synchronize: process.env.NODE_ENV !== 'production',
  logging: process.env.NODE_ENV === 'development',
};
