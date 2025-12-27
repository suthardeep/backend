import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddWarehouseUserNameAndSensitiveFields1734847300000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add firstName column
    await queryRunner.addColumn(
      'warehouse_users',
      new TableColumn({
        name: 'first_name',
        type: 'varchar',
        length: '100',
        isNullable: true,
      }),
    );

    // Add lastName column
    await queryRunner.addColumn(
      'warehouse_users',
      new TableColumn({
        name: 'last_name',
        type: 'varchar',
        length: '100',
        isNullable: true,
      }),
    );

    // Make fullName nullable
    await queryRunner.changeColumn(
      'warehouse_users',
      'fullName',
      new TableColumn({
        name: 'fullName',
        type: 'varchar',
        length: '255',
        isNullable: true,
      }),
    );

    // Add allowSensitiveInfo column
    await queryRunner.addColumn(
      'warehouse_users',
      new TableColumn({
        name: 'allowSensitiveInfo',
        type: 'boolean',
        default: false,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove columns in reverse order
    await queryRunner.dropColumn('warehouse_users', 'allowSensitiveInfo');

    // Revert fullName to NOT NULL
    await queryRunner.changeColumn(
      'warehouse_users',
      'fullName',
      new TableColumn({
        name: 'fullName',
        type: 'varchar',
        length: '255',
        isNullable: false,
      }),
    );

    await queryRunner.dropColumn('warehouse_users', 'last_name');
    await queryRunner.dropColumn('warehouse_users', 'first_name');
  }
}
