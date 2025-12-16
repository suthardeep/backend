import { DataSource } from 'typeorm';
import { seedPermissions } from './seed-permissions';
import { seedSuperAdminRole } from './seed-super-admin-role';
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

async function runSeeds() {
  console.log('🌱 Starting database seeding...\n');

  try {
    await AppDataSource.initialize();
    console.log('✅ Database connection established\n');

    // Run seeders in order
    console.log('📋 Step 1: Seeding permissions...');
    await seedPermissions(AppDataSource);
    console.log('');

    console.log('👑 Step 2: Seeding Super Admin role...');
    await seedSuperAdminRole(AppDataSource);
    console.log('');

    console.log('✅ All seeds completed successfully! 🎉');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  } finally {
    await AppDataSource.destroy();
    console.log('\n🔌 Database connection closed');
  }
}

// Run the seeder
void runSeeds();
