import { MigrationInterface, QueryRunner, Table, Index } from 'typeorm';

export class CreateMediaFilesTable1701360000000 implements MigrationInterface {
  name = 'CreateMediaFilesTable1701360000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'media_files',
        columns: [
          {
            name: 'id',
            type: 'varchar',
            length: '36',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: '(UUID())',
          },
          {
            name: 'originalName',
            type: 'varchar',
            length: '255',
            isNullable: false,
          },
          {
            name: 'fileName',
            type: 'varchar',
            length: '255',
            isNullable: false,
            isUnique: true,
          },
          {
            name: 's3Url',
            type: 'varchar',
            length: '500',
            isNullable: false,
          },
          {
            name: 'mimeType',
            type: 'varchar',
            length: '100',
            isNullable: false,
          },
          {
            name: 'fileSize',
            type: 'bigint',
            isNullable: false,
          },
          {
            name: 'type',
            type: 'enum',
            enum: ['image', 'document', 'video'],
            default: "'image'",
            isNullable: false,
          },
          {
            name: 'group',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'associatedEntityId',
            type: 'varchar',
            length: '36',
            isNullable: true,
          },
          {
            name: 'uploadedBy',
            type: 'varchar',
            length: '36',
            isNullable: false,
          },
          {
            name: 'status',
            type: 'enum',
            enum: ['active', 'deleted', 'processing'],
            default: "'active'",
            isNullable: false,
          },
          {
            name: 'metadata',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            isNullable: false,
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            onUpdate: 'CURRENT_TIMESTAMP',
            isNullable: false,
          },
        ],
      }),
      true,
    );

    // Create indexes for better performance
    await queryRunner.createIndex(
      'media_files',
      new Index({
        name: 'IDX_MEDIA_GROUP_ENTITY',
        columnNames: ['group', 'associatedEntityId'],
      }),
    );

    await queryRunner.createIndex(
      'media_files',
      new Index({
        name: 'IDX_MEDIA_UPLOADER_DATE',
        columnNames: ['uploadedBy', 'createdAt'],
      }),
    );

    await queryRunner.createIndex(
      'media_files',
      new Index({
        name: 'IDX_MEDIA_STATUS',
        columnNames: ['status'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropIndex('media_files', 'IDX_MEDIA_STATUS');
    await queryRunner.dropIndex('media_files', 'IDX_MEDIA_UPLOADER_DATE');
    await queryRunner.dropIndex('media_files', 'IDX_MEDIA_GROUP_ENTITY');
    await queryRunner.dropTable('media_files');
  }
}
