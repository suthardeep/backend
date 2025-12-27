import { DataSource } from 'typeorm';
import { WarehouseUser } from '../entities/warehouse-user.entity';
import { Warehouse } from '../entities/warehouse.entity';
import { WarehouseRole } from '../entities/warehouse-role.entity';
import { PasswordUtil } from '../../../../common/src/utils/password.util';
import { WarehouseUserRole } from '../../../../common/src/enums';

export async function seedWarehouseTestUser(dataSource: DataSource) {
  const warehouseUserRepo = dataSource.getRepository(WarehouseUser);
  const warehouseRepo = dataSource.getRepository(Warehouse);
  const roleRepo = dataSource.getRepository(WarehouseRole);

  const testEmail = 'warehouse@test.com';
  const testPassword = 'Test@123';

  // Check if test user already exists
  const existingUser = await warehouseUserRepo.findOne({
    where: { email: testEmail },
  });

  if (existingUser) {
    console.log(`⚠ Test warehouse user already exists: ${testEmail}`);
    return;
  }

  // Get or create a test warehouse
  let testWarehouse = await warehouseRepo.findOne({
    where: { name: 'Test Warehouse' },
  });

  if (!testWarehouse) {
    testWarehouse = warehouseRepo.create({
      name: 'Test Warehouse',
      code: 'WH-TEST-001',
      address: {
        street: '123 Test Street',
        city: 'Test City',
        state: 'Test State',
        pincode: '123456',
        country: 'India',
      },
      phone: '+91 9876543210',
      email: 'warehouse@test.com',
      isActive: true,
      createdByAdminId: 'system', // System created
    });
    await warehouseRepo.save(testWarehouse);
    console.log(`Created test warehouse: ${testWarehouse.name}`);
  }

  // Get Warehouse Super Admin role
  const superAdminRole = await roleRepo.findOne({
    where: { name: 'Warehouse Super Admin' },
  });

  // Hash password
  const passwordHash = await PasswordUtil.hash(testPassword);

  // Create test warehouse admin user
  const testUser = warehouseUserRepo.create({
    email: testEmail,
    passwordHash,
    fullName: 'Test Warehouse Admin',
    role: WarehouseUserRole.WAREHOUSE_ADMIN,
    warehouseId: testWarehouse.id,
    customRoleId: superAdminRole?.id,
    isActive: true,
    createdByAdminId: 'system', // System created
  });

  await warehouseUserRepo.save(testUser);

  console.log(`✔ Created test warehouse admin user:`);
  console.log(`   Email: ${testEmail}`);
  console.log(`   Password: ${testPassword}`);
  console.log(`   Warehouse: ${testWarehouse.name}`);
  if (superAdminRole) {
    console.log(`   Role: ${superAdminRole.name}`);
  }
}
