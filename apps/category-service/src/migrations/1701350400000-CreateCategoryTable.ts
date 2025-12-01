import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class CreateCategoryTable1701350400000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'categories',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'uuid_generate_v4()',
          },
          {
            name: 'name',
            type: 'varchar',
            length: '255',
            isNullable: false,
          },
          {
            name: 'slug',
            type: 'varchar',
            length: '255',
            isNullable: false,
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'image',
            type: 'varchar',
            length: '500',
            isNullable: true,
          },
          {
            name: 'parentId',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'fullPath',
            type: 'varchar',
            length: '255',
            default: "''",
            isNullable: false,
          },
          {
            name: 'level',
            type: 'int',
            default: 0,
            isNullable: false,
          },
          {
            name: 'isActive',
            type: 'boolean',
            default: true,
            isNullable: false,
          },
          {
            name: 'displayOrder',
            type: 'int',
            default: 0,
            isNullable: false,
          },
          {
            name: 'createdByAdminId',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'now()',
            isNullable: false,
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'now()',
            isNullable: false,
          },
        ],
      }),
      true,
    );

    // Create indexes
    await queryRunner.createIndex(
      'categories',
      new TableIndex({
        name: 'idx_parent_id',
        columnNames: ['parentId'],
      }),
    );

    await queryRunner.createIndex(
      'categories',
      new TableIndex({
        name: 'idx_slug_parent',
        columnNames: ['slug', 'parentId'],
        isUnique: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('categories');
  }
}
