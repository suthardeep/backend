import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddDocumentIdsToVendor1733231000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add document ID fields for media service integration
    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'panCardDocumentId',
        type: 'varchar',
        isNullable: true,
        comment: 'PAN card document ID from media service',
      }),
    );

    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'businessCertificateId',
        type: 'varchar',
        isNullable: true,
        comment:
          'Business registration certificate document ID from media service',
      }),
    );

    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'gstCertificateId',
        type: 'varchar',
        isNullable: true,
        comment: 'GST certificate document ID from media service',
      }),
    );

    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'brandDocumentId',
        type: 'varchar',
        isNullable: true,
        comment: 'Brand document ID from media service',
      }),
    );

    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'bankProofDocumentId',
        type: 'varchar',
        isNullable: true,
        comment: 'Bank proof document ID from media service',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop columns in reverse order
    await queryRunner.dropColumn('vendors', 'bankProofDocumentId');
    await queryRunner.dropColumn('vendors', 'brandDocumentId');
    await queryRunner.dropColumn('vendors', 'gstCertificateId');
    await queryRunner.dropColumn('vendors', 'businessCertificateId');
    await queryRunner.dropColumn('vendors', 'panCardDocumentId');
  }
}
