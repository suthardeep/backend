import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserContextToMediaFiles1733270000000
  implements MigrationInterface
{
  name = 'AddUserContextToMediaFiles1733270000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add new columns
    await queryRunner.query(`
      ALTER TABLE \`media_files\`
      ADD COLUMN \`ssoUserId\` varchar(36) NULL COMMENT 'SSO user reference for traceability'
    `);

    await queryRunner.query(`
      ALTER TABLE \`media_files\`
      ADD COLUMN \`uploaderType\` enum('vendor', 'customer', 'admin') NOT NULL DEFAULT 'admin' COMMENT 'User type for easy filtering'
    `);

    // Update the uploadedBy column comment for clarity
    await queryRunner.query(`
      ALTER TABLE \`media_files\`
      MODIFY COLUMN \`uploadedBy\` varchar(36) NOT NULL COMMENT 'Business entity ID (vendor.id, customer.id, admin.id)'
    `);

    // Add new indexes for better query performance
    await queryRunner.query(`
      CREATE INDEX \`IDX_media_files_uploaderType_createdAt\`
      ON \`media_files\` (\`uploaderType\`, \`createdAt\`)
    `);

    await queryRunner.query(`
      CREATE INDEX \`IDX_media_files_ssoUserId\`
      ON \`media_files\` (\`ssoUserId\`)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.query(`
      DROP INDEX \`IDX_media_files_uploaderType_createdAt\`
      ON \`media_files\`
    `);

    await queryRunner.query(`
      DROP INDEX \`IDX_media_files_ssoUserId\`
      ON \`media_files\`
    `);

    // Revert uploadedBy column comment
    await queryRunner.query(`
      ALTER TABLE \`media_files\`
      MODIFY COLUMN \`uploadedBy\` varchar(36) NOT NULL COMMENT 'user ID from SSO'
    `);

    // Drop new columns
    await queryRunner.query(`
      ALTER TABLE \`media_files\`
      DROP COLUMN \`uploaderType\`
    `);

    await queryRunner.query(`
      ALTER TABLE \`media_files\`
      DROP COLUMN \`ssoUserId\`
    `);
  }
}
