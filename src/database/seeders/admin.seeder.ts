import { DataSource } from 'typeorm';
import { AdminUser, AdminRole } from '../admin/entities/admin-user.entity';
import { PasswordUtil } from '../../common/utils/password.util';

export async function seedAdminUser(dataSource: DataSource): Promise<void> {
  const adminRepository = dataSource.getRepository(AdminUser);

  // Check if any admin exists
  const existingAdmin = await adminRepository.findOne({
    where: { email: 'admin@aavak.com' },
  });

  if (existingAdmin) {
    console.log('Admin user already exists. Skipping seed.');
    return;
  }

  // Create default admin user
  const passwordHash = await PasswordUtil.hash('Admin@123456');

  const adminUser = adminRepository.create({
    email: 'admin@aavak.com',
    passwordHash,
    fullName: 'Aavak Super Admin',
    role: AdminRole.SUPER_ADMIN,
    isActive: true,
  });
  await adminRepository.save(adminUser);

  console.log('Default admin user created successfully!');
  console.log('Email: admin@aavak.com');
  console.log('Password: Admin@123456');
  console.log(
    'IMPORTANT: Please change this password immediately after first login!',
  );
}

export async function runAdminSeeder(): Promise<void> {
  // This function can be called from a separate script
  const { dataSourceConfig } = await import('../database.config');
  const dataSource = new DataSource(dataSourceConfig);

  try {
    await dataSource.initialize();
    console.log('Database connection established');

    await seedAdminUser(dataSource);

    await dataSource.destroy();
    console.log('Seeding completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error during seeding:', error);
    await dataSource.destroy();
    process.exit(1);
  }
}

// Allow running this file directly
if (require.main === module) {
  void runAdminSeeder();
}
