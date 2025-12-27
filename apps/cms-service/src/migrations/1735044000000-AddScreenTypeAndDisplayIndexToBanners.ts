import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddScreenTypeAndDisplayIndexToBanners1735044000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add screenType column
    await queryRunner.addColumn(
      'banners',
      new TableColumn({
        name: 'screenType',
        type: 'enum',
        enum: [
          'HOME',
          'CART',
          'CHECKOUT',
          'PRODUCT_DETAIL',
          'CATEGORY',
          'PROFILE',
          'ORDERS',
        ],
        isNullable: false,
        default: "'HOME'",
      }),
    );

    // Add displayIndex column
    await queryRunner.addColumn(
      'banners',
      new TableColumn({
        name: 'displayIndex',
        type: 'int',
        isNullable: false,
        default: 0,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('banners', 'displayIndex');
    await queryRunner.dropColumn('banners', 'screenType');
  }
}
