import { MigrationInterface, QueryRunner, Table, TableColumn, TableForeignKey, TableIndex } from 'typeorm';

export class AddPricingTierEntity1734513000000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create pricing_tiers table
        await queryRunner.createTable(
            new Table({
                name: 'pricing_tiers',
                columns: [
                    {
                        name: 'id',
                        type: 'uuid',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                        default: 'uuid_generate_v4()',
                    },
                    {
                        name: 'name',
                        type: 'varchar',
                        length: '255',
                        isNullable: false,
                    },
                    {
                        name: 'platformCharges',
                        type: 'decimal',
                        precision: 10,
                        scale: 2,
                        isNullable: false,
                    },
                    {
                        name: 'platformChargesType',
                        type: 'enum',
                        enum: ['PERCENTAGE', 'FIXED'],
                        isNullable: false,
                    },
                    {
                        name: 'closingFee',
                        type: 'decimal',
                        precision: 10,
                        scale: 2,
                        isNullable: false,
                    },
                    {
                        name: 'closingFeeType',
                        type: 'enum',
                        enum: ['PERCENTAGE', 'FIXED'],
                        isNullable: false,
                    },
                    {
                        name: 'referralFee',
                        type: 'decimal',
                        precision: 10,
                        scale: 2,
                        isNullable: false,
                    },
                    {
                        name: 'referralFeeType',
                        type: 'enum',
                        enum: ['PERCENTAGE', 'FIXED'],
                        isNullable: false,
                    },
                    {
                        name: 'aavakCoins',
                        type: 'decimal',
                        precision: 10,
                        scale: 2,
                        default: 0,
                        isNullable: false,
                    },
                    {
                        name: 'aavakCoinsType',
                        type: 'enum',
                        enum: ['PERCENTAGE', 'FIXED'],
                        default: "'PERCENTAGE'",
                        isNullable: false,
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

        // Create unique index on name
        await queryRunner.createIndex(
            'pricing_tiers',
            new TableIndex({
                name: 'IDX_pricing_tiers_name',
                columnNames: ['name'],
                isUnique: true,
            }),
        );

        // Add pricingTierId column to category_config
        await queryRunner.addColumn(
            'category_config',
            new TableColumn({
                name: 'pricingTierId',
                type: 'uuid',
                isNullable: true,
            }),
        );

        // Add foreign key constraint
        await queryRunner.createForeignKey(
            'category_config',
            new TableForeignKey({
                name: 'FK_category_config_pricing_tier',
                columnNames: ['pricingTierId'],
                referencedTableName: 'pricing_tiers',
                referencedColumnNames: ['id'],
                onDelete: 'RESTRICT',
            }),
        );

        // Note: Keeping old pricingTiers JSON column for backward compatibility
        // Will be removed in a future migration after data migration
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop foreign key
        await queryRunner.dropForeignKey(
            'category_config',
            'FK_category_config_pricing_tier',
        );

        // Drop column from category_config
        await queryRunner.dropColumn('category_config', 'pricingTierId');

        // Drop pricing_tiers table
        await queryRunner.dropTable('pricing_tiers');
    }
}
