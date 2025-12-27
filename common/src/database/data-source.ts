import * as dotenv from 'dotenv';
import * as path from 'path';
import { glob } from 'glob';
import { DataSource } from 'typeorm';

// Load .env file for migrations - MUST be before any config imports
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

// Import all entities directly
import { MediaFile } from '../../../apps/media/src/entities/media.entity';
import { TestTable } from '../../../apps/media/src/entities/test.entity';
import { Vendor } from '../../../apps/vendor-service/src/entities/vendor.entity';
import { VendorDetails } from '../../../apps/vendor-service/src/entities/vendor-details.entity';
import { Customer } from '../../../apps/customer-service/src/entities/customer.entity';
import { AdminUser } from '../../../apps/admin-service/src/entities/admin-user.entity';
import { Category } from '../../../apps/category-service/src/entities/category.entity';
import { CategoryConfig } from '../../../apps/category-service/src/entities/category-config.entity';
import { PricingTier } from '../../../apps/category-service/src/entities/pricing-tier.entity';
import { Section } from '../../../apps/cms-service/src/entities/section.entity';

const dataSourceConfig = {
  type: 'mysql' as const,
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  username: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_DATABASE || 'aavak_v2',
  entities: [
    MediaFile,
    TestTable,
    Vendor,
    VendorDetails,
    Customer,
    AdminUser,
    Category,
    CategoryConfig,
    PricingTier,
    Section,
  ],
  migrations: ['common/src/database/migrations/*.ts', 'dist/common/src/database/migrations/*.js'],
  synchronize: false,
  logging: process.env.NODE_ENV === 'development',
};

export const AppDataSource = new DataSource(dataSourceConfig);

