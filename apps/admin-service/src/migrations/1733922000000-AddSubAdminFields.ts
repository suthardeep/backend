import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
  TableForeignKey,
} from 'typeorm';

export class AddSubAdminFields1733922000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add firstName and lastName columns (temporarily nullable)
    await queryRunner.addColumn(
      'admin_users',
      new TableColumn({
        name: 'first_name',
        type: 'varchar',
        length: '100',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'admin_users',
      new TableColumn({
        name: 'last_name',
        type: 'varchar',
        length: '100',
        isNullable: true,
      }),
    );

    // Migrate existing data: split fullName into firstName and lastName
    await queryRunner.query(`
      UPDATE admin_users
      SET
        first_name = CASE
          WHEN LOCATE(' ', full_name) > 0
          THEN SUBSTRING(full_name, 1, LOCATE(' ', full_name) - 1)
          ELSE full_name
        END,
        last_name = CASE
          WHEN LOCATE(' ', full_name) > 0
          THEN SUBSTRING(full_name, LOCATE(' ', full_name) + 1)
          ELSE ''
        END
      WHERE first_name IS NULL
    `);

    // Make columns NOT NULL after migration
    await queryRunner.changeColumn(
      'admin_users',
      'first_name',
      new TableColumn({
        name: 'first_name',
        type: 'varchar',
        length: '100',
        isNullable: false,
      }),
    );

    await queryRunner.changeColumn(
      'admin_users',
      'last_name',
      new TableColumn({
        name: 'last_name',
        type: 'varchar',
        length: '100',
        isNullable: false,
      }),
    );

    // Drop fullName column
    await queryRunner.dropColumn('admin_users', 'full_name');

    // Add customRoleId column
    await queryRunner.addColumn(
      'admin_users',
      new TableColumn({
        name: 'custom_role_id',
        type: 'uuid',
        isNullable: true,
      }),
    );

    // Add foreign key to roles table
    await queryRunner.createForeignKey(
      'admin_users',
      new TableForeignKey({
        columnNames: ['custom_role_id'],
        referencedTableName: 'roles',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    );

    // Add profileImageUrl column
    await queryRunner.addColumn(
      'admin_users',
      new TableColumn({
        name: 'profile_image_url',
        type: 'varchar',
        length: '500',
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop profileImageUrl column
    await queryRunner.dropColumn('admin_users', 'profile_image_url');

    // Drop foreign key
    const table = await queryRunner.getTable('admin_users');
    const foreignKey = table?.foreignKeys.find(
      (fk) => fk.columnNames.indexOf('custom_role_id') !== -1,
    );
    if (foreignKey) {
      await queryRunner.dropForeignKey('admin_users', foreignKey);
    }

    // Drop customRoleId column
    await queryRunner.dropColumn('admin_users', 'custom_role_id');

    // Add fullName column back
    await queryRunner.addColumn(
      'admin_users',
      new TableColumn({
        name: 'full_name',
        type: 'varchar',
        length: '255',
        isNullable: true,
      }),
    );

    // Concatenate firstName and lastName back to fullName
    await queryRunner.query(`
      UPDATE admin_users
      SET full_name = CONCAT(first_name, ' ', last_name)
    `);

    // Make fullName NOT NULL
    await queryRunner.changeColumn(
      'admin_users',
      'full_name',
      new TableColumn({
        name: 'full_name',
        type: 'varchar',
        length: '255',
        isNullable: false,
      }),
    );

    // Drop firstName and lastName
    await queryRunner.dropColumn('admin_users', 'first_name');
    await queryRunner.dropColumn('admin_users', 'last_name');
  }
}
