import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddRejectionFieldsToVendor1701350500000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add rejectionStep column
    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'rejectionStep',
        type: 'int',
        isNullable: true,
        comment: 'Which onboarding step (1-5) was rejected',
      }),
    );

    // Add rejectionReason column (JSON)
    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'rejectionReason',
        type: 'json',
        isNullable: true,
        comment:
          'Detailed rejection reason with step, reason, failedField, timestamp, rejectedBy',
      }),
    );

    // Add rejectionHistory column (JSON array)
    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'rejectionHistory',
        type: 'json',
        isNullable: true,
        comment: 'Array of all rejections with resolution timestamps',
      }),
    );

    // Add lastRejectionAt column
    await queryRunner.addColumn(
      'vendors',
      new TableColumn({
        name: 'lastRejectionAt',
        type: 'datetime',
        isNullable: true,
        comment: 'Timestamp of the most recent rejection',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop columns in reverse order
    await queryRunner.dropColumn('vendors', 'lastRejectionAt');
    await queryRunner.dropColumn('vendors', 'rejectionHistory');
    await queryRunner.dropColumn('vendors', 'rejectionReason');
    await queryRunner.dropColumn('vendors', 'rejectionStep');
  }
}
