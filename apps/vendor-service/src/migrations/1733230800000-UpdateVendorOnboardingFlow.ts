import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class UpdateVendorOnboardingFlow1733230800000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add Terms & Conditions acceptance
    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'acceptedTC',
        type: 'boolean',
        default: false,
        comment: 'Whether vendor has accepted Terms & Conditions',
      }),
    );

    // Add GST conditional logic fields
    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'hasGST',
        type: 'boolean',
        default: false,
        comment: 'Whether vendor has GST number',
      }),
    );

    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'selfDeclared',
        type: 'boolean',
        default: false,
        comment: 'Whether vendor has self-declared no GST',
      }),
    );

    // Add brand details fields
    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'brandName',
        type: 'varchar',
        isNullable: true,
        comment: 'Brand name',
      }),
    );

    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'natureOfBusiness',
        type: 'varchar',
        isNullable: true,
        comment: 'Nature of business',
      }),
    );

    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'brandOwnerType',
        type: 'varchar',
        isNullable: true,
        comment: 'Brand owner type: owner, manufacturer, importer',
      }),
    );

    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'selectedCategory',
        type: 'varchar',
        isNullable: true,
        comment: 'Selected business category',
      }),
    );

    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'website',
        type: 'varchar',
        isNullable: true,
        comment: 'Company website URL',
      }),
    );

    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'socialMedia',
        type: 'varchar',
        isNullable: true,
        comment: 'Social media handles',
      }),
    );

    // Add bank details fields
    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'accountNumber',
        type: 'varchar',
        isNullable: true,
        comment: 'Bank account number',
      }),
    );

    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'ifscCode',
        type: 'varchar',
        isNullable: true,
        comment: 'Bank IFSC code',
      }),
    );

    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'accountHolderName',
        type: 'varchar',
        isNullable: true,
        comment: 'Bank account holder name',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop columns in reverse order
    await queryRunner.dropColumn('vendors', 'accountHolderName');
    await queryRunner.dropColumn('vendors', 'ifscCode');
    await queryRunner.dropColumn('vendors', 'accountNumber');
    await queryRunner.dropColumn('vendors', 'socialMedia');
    await queryRunner.dropColumn('vendors', 'website');
    await queryRunner.dropColumn('vendors', 'selectedCategory');
    await queryRunner.dropColumn('vendors', 'brandOwnerType');
    await queryRunner.dropColumn('vendors', 'natureOfBusiness');
    await queryRunner.dropColumn('vendors', 'brandName');
    await queryRunner.dropColumn('vendors', 'selfDeclared');
    await queryRunner.dropColumn('vendors', 'hasGST');
    await queryRunner.dropColumn('vendors', 'acceptedTC');
  }
}
