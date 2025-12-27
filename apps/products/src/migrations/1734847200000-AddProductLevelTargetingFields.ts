import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddProductLevelTargetingFields1734847200000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add targetAge column
    await queryRunner.addColumn(
      'products',
      new TableColumn({
        name: 'targetAge',
        type: 'varchar',
        length: '100',
        isNullable: true,
      }),
    );

    // Add targetGender column
    await queryRunner.addColumn(
      'products',
      new TableColumn({
        name: 'targetGender',
        type: 'enum',
        enum: ['Unisex', 'Male', 'Female'],
        isNullable: true,
      }),
    );

    // Add quantity column
    await queryRunner.addColumn(
      'products',
      new TableColumn({
        name: 'quantity',
        type: 'int',
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove columns in reverse order
    await queryRunner.dropColumn('products', 'quantity');
    await queryRunner.dropColumn('products', 'targetGender');
    await queryRunner.dropColumn('products', 'targetAge');
  }
}
