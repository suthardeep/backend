import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddWarehouseRBACTables1734624000000 implements MigrationInterface {
  name = 'AddWarehouseRBACTables1734624000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create warehouse_roles table
    await queryRunner.query(`
      CREATE TABLE \`warehouse_roles\` (
        \`id\` varchar(36) NOT NULL,
        \`name\` varchar(100) NOT NULL,
        \`created_by_warehouse_user_id\` varchar(36) NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_warehouse_role_name\` (\`name\`),
        INDEX \`IDX_warehouse_role_created_by\` (\`created_by_warehouse_user_id\`)
      ) ENGINE=InnoDB
    `);

    // Create warehouse_permissions table
    await queryRunner.query(`
      CREATE TABLE \`warehouse_permissions\` (
        \`id\` varchar(36) NOT NULL,
        \`name\` varchar(100) NOT NULL,
        \`module\` varchar(50) NOT NULL,
        \`action\` enum('VIEW', 'ADD', 'EDIT', 'DELETE') NOT NULL,
        \`frontend_route\` varchar(255) NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_warehouse_permission_name\` (\`name\`),
        INDEX \`IDX_warehouse_permission_module\` (\`module\`)
      ) ENGINE=InnoDB
    `);

    // Create warehouse_role_permissions junction table
    await queryRunner.query(`
      CREATE TABLE \`warehouse_role_permissions\` (
        \`id\` varchar(36) NOT NULL,
        \`role_id\` varchar(36) NOT NULL,
        \`permission_id\` varchar(36) NOT NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_warehouse_role_permission_role\` (\`role_id\`),
        INDEX \`IDX_warehouse_role_permission_permission\` (\`permission_id\`),
        CONSTRAINT \`FK_warehouse_role_permission_role\` FOREIGN KEY (\`role_id\`) REFERENCES \`warehouse_roles\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_warehouse_role_permission_permission\` FOREIGN KEY (\`permission_id\`) REFERENCES \`warehouse_permissions\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    // Create warehouse_user_roles junction table
    await queryRunner.query(`
      CREATE TABLE \`warehouse_user_roles\` (
        \`warehouse_user_id\` varchar(36) NOT NULL,
        \`role_id\` varchar(36) NOT NULL,
        PRIMARY KEY (\`warehouse_user_id\`, \`role_id\`),
        INDEX \`IDX_warehouse_user_roles_user\` (\`warehouse_user_id\`),
        INDEX \`IDX_warehouse_user_roles_role\` (\`role_id\`),
        CONSTRAINT \`FK_warehouse_user_roles_user\` FOREIGN KEY (\`warehouse_user_id\`) REFERENCES \`warehouse_users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_warehouse_user_roles_role\` FOREIGN KEY (\`role_id\`) REFERENCES \`warehouse_roles\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    // Add custom_role_id and profile_image_url to warehouse_users table
    await queryRunner.query(`
      ALTER TABLE \`warehouse_users\`
      ADD COLUMN \`custom_role_id\` varchar(36) NULL,
      ADD COLUMN \`profile_image_url\` varchar(512) NULL
    `);

    // Add foreign key for custom_role_id
    await queryRunner.query(`
      ALTER TABLE \`warehouse_users\`
      ADD CONSTRAINT \`FK_warehouse_user_custom_role\`
      FOREIGN KEY (\`custom_role_id\`) REFERENCES \`warehouse_roles\`(\`id\`)
      ON DELETE SET NULL ON UPDATE NO ACTION
    `);

    // Add index for custom_role_id
    await queryRunner.query(`
      CREATE INDEX \`IDX_warehouse_user_custom_role\` ON \`warehouse_users\` (\`custom_role_id\`)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key and index from warehouse_users
    await queryRunner.query(`
      ALTER TABLE \`warehouse_users\`
      DROP FOREIGN KEY \`FK_warehouse_user_custom_role\`
    `);

    await queryRunner.query(`
      DROP INDEX \`IDX_warehouse_user_custom_role\` ON \`warehouse_users\`
    `);

    // Drop columns from warehouse_users
    await queryRunner.query(`
      ALTER TABLE \`warehouse_users\`
      DROP COLUMN \`custom_role_id\`,
      DROP COLUMN \`profile_image_url\`
    `);

    // Drop junction tables
    await queryRunner.query(`DROP TABLE \`warehouse_user_roles\``);
    await queryRunner.query(`DROP TABLE \`warehouse_role_permissions\``);

    // Drop main tables
    await queryRunner.query(`DROP TABLE \`warehouse_permissions\``);
    await queryRunner.query(`DROP TABLE \`warehouse_roles\``);
  }
}
