import { DataSource } from 'typeorm';
import { seedWarehousePermissions } from './seed-warehouse-permissions';
import { seedWarehouseSuperAdminRole } from './seed-warehouse-super-admin-role';
import { seedWarehouseTestUser } from './seed-warehouse-test-user';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  username: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_DATABASE || 'aavak_v2',
  entities: [__dirname + '/../entities/*.entity{.ts,.js}'],
  synchronize: false,
});

async function runWarehouseSeeds() {
  console.log('🌱 Starting warehouse service seeding...\n');

  try {
    await AppDataSource.initialize();
    console.log('✅ Database connection established\n');

    // 1. Seed permissions first
    console.log('📋 Seeding warehouse permissions...');
    await seedWarehousePermissions(AppDataSource);
    console.log('');

    // 2. Seed super admin role
    console.log('👑 Seeding warehouse super admin role...');
    await seedWarehouseSuperAdminRole(AppDataSource);
    console.log('');

    // 3. Seed test warehouse admin user
    console.log('👤 Seeding test warehouse admin user...');
    await seedWarehouseTestUser(AppDataSource);
    console.log('');

    console.log('✅ All warehouse seeds completed successfully! 🎉');
  } catch (error) {
    console.error('❌ Error during warehouse seeding:', error);
    process.exit(1);
  } finally {
    await AppDataSource.destroy();
    console.log('\n🔌 Database connection closed');
  }
}

// Run the seeder
void runWarehouseSeeds();
