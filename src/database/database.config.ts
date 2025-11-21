import { TypeOrmModuleOptions } from '@nestjs/typeorm';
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

export const databaseConfig: TypeOrmModuleOptions = {
  type: 'mysql',
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '3307'),
  username: process.env.DATABASE_USER || 'admin',
  password: process.env.DATABASE_PASSWORD || 'admin',
  database: process.env.DATABASE_NAME || 'aavak_db',
  entities: [
    AavakUser,
    OtpVerification,
    Customer,
    Vendor,
    VendorDocument,
    VendorStaff,
    AdminUser,
    Warehouse,
    WarehouseUser,
  ],
  synchronize: true, // Only for development
  logging: true,
};

export const dataSourceConfig: DataSourceOptions = {
  type: 'mysql',
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '3307'),
  username: process.env.DATABASE_USER || 'admin',
  password: process.env.DATABASE_PASSWORD || 'admin',
  database: process.env.DATABASE_NAME || 'aavak_db',
  entities: [
    AavakUser,
    OtpVerification,
    Customer,
    Vendor,
    VendorDocument,
    VendorStaff,
    AdminUser,
    Warehouse,
    WarehouseUser,
  ],
  synchronize: true,
  logging: true,
};
