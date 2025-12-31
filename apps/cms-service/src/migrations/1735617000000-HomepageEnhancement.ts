import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class HomepageEnhancement1735617000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Step 1: Add new columns
    await queryRunner.addColumn(
      'homepages',
      new TableColumn({
        name: 'isActive',
        type: 'boolean',
        isNullable: false,
        default: true,
      }),
    );

    await queryRunner.addColumn(
      'homepages',
      new TableColumn({
        name: 'published',
        type: 'boolean',
        isNullable: false,
        default: false,
      }),
    );

    await queryRunner.addColumn(
      'homepages',
      new TableColumn({
        name: 'versionName',
        type: 'varchar',
        length: '200',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'homepages',
      new TableColumn({
        name: 'heroStyling',
        type: 'json',
        isNullable: true, // Temporarily nullable for migration
      }),
    );

    await queryRunner.addColumn(
      'homepages',
      new TableColumn({
        name: 'coins',
        type: 'json',
        isNullable: true,
      }),
    );

    // Step 2: Migrate existing data
    // Build heroStyling from existing primaryColor, secondaryColor, backgroundColor, heroImage
    await queryRunner.query(`
      UPDATE homepages
      SET heroStyling = JSON_OBJECT(
        'primaryColor', COALESCE(primaryColor, '#6366F1'),
        'secondaryColor', COALESCE(secondaryColor, '#8B5CF6'),
        'backgroundColor', COALESCE(backgroundColor, '#FFFFFF'),
        'hasGradient', false,
        'heroImage', heroImage
      )
    `);

    // Set isActive based on existing active column
    await queryRunner.query(`
      UPDATE homepages
      SET isActive = active
    `);

    // Set published based on existing status column
    await queryRunner.query(`
      UPDATE homepages
      SET published = CASE WHEN status = 'PUBLISHED' THEN true ELSE false END
    `);

    // Step 3: Change heroStyling to NOT NULL now that data is migrated
    await queryRunner.changeColumn(
      'homepages',
      'heroStyling',
      new TableColumn({
        name: 'heroStyling',
        type: 'json',
        isNullable: false,
      }),
    );

    // Step 4: Drop old columns
    await queryRunner.dropColumn('homepages', 'stateId');
    await queryRunner.dropColumn('homepages', 'isPriority');
    await queryRunner.dropColumn('homepages', 'status');
    await queryRunner.dropColumn('homepages', 'active');
    await queryRunner.dropColumn('homepages', 'heroImage');
    await queryRunner.dropColumn('homepages', 'primaryColor');
    await queryRunner.dropColumn('homepages', 'secondaryColor');

    // Step 5: Make all remaining color columns nullable
    const colorColumns = [
      'searchColor',
      'textColor',
      'backgroundColor',
      'imageBgColor',
      'notificationIconColor',
      'notificationTextColor',
      'notificationBackgroundColor',
      'notificationImageBgColor',
      'locationChangeColor',
      'locationCtaModalColor',
      'locationIconColor',
      'locationAddressColor',
      'searchBackgroundColor',
      'searchForegroundColor',
      'searchIconsColor',
      'secondaryTextColor',
      'shimmerColor',
      'loadingIndicatorColor',
    ];

    for (const columnName of colorColumns) {
      await queryRunner.changeColumn(
        'homepages',
        columnName,
        new TableColumn({
          name: columnName,
          type: 'varchar',
          length: '50',
          isNullable: true,
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Reverse migration - add back old columns
    await queryRunner.addColumn(
      'homepages',
      new TableColumn({
        name: 'stateId',
        type: 'varchar',
        length: '100',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'homepages',
      new TableColumn({
        name: 'isPriority',
        type: 'boolean',
        default: false,
      }),
    );

    await queryRunner.addColumn(
      'homepages',
      new TableColumn({
        name: 'status',
        type: 'enum',
        enum: ['DRAFT', 'PUBLISHED'],
        default: "'PUBLISHED'",
      }),
    );

    await queryRunner.addColumn(
      'homepages',
      new TableColumn({
        name: 'active',
        type: 'boolean',
        default: true,
      }),
    );

    await queryRunner.addColumn(
      'homepages',
      new TableColumn({
        name: 'heroImage',
        type: 'text',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'homepages',
      new TableColumn({
        name: 'primaryColor',
        type: 'varchar',
        length: '50',
        isNullable: false,
      }),
    );

    await queryRunner.addColumn(
      'homepages',
      new TableColumn({
        name: 'secondaryColor',
        type: 'varchar',
        length: '50',
        isNullable: false,
      }),
    );

    // Restore data from heroStyling
    await queryRunner.query(`
      UPDATE homepages
      SET
        primaryColor = JSON_UNQUOTE(JSON_EXTRACT(heroStyling, '$.primaryColor')),
        secondaryColor = JSON_UNQUOTE(JSON_EXTRACT(heroStyling, '$.secondaryColor')),
        heroImage = JSON_UNQUOTE(JSON_EXTRACT(heroStyling, '$.heroImage'))
    `);

    // Restore active and status
    await queryRunner.query(`
      UPDATE homepages
      SET active = isActive
    `);

    await queryRunner.query(`
      UPDATE homepages
      SET status = CASE WHEN published = true THEN 'PUBLISHED' ELSE 'DRAFT' END
    `);

    // Drop new columns
    await queryRunner.dropColumn('homepages', 'coins');
    await queryRunner.dropColumn('homepages', 'heroStyling');
    await queryRunner.dropColumn('homepages', 'versionName');
    await queryRunner.dropColumn('homepages', 'published');
    await queryRunner.dropColumn('homepages', 'isActive');

    // Make color columns NOT NULL again
    const colorColumns = [
      'searchColor',
      'textColor',
      'backgroundColor',
      'imageBgColor',
      'notificationIconColor',
      'notificationTextColor',
      'notificationBackgroundColor',
      'notificationImageBgColor',
      'locationChangeColor',
      'locationCtaModalColor',
      'locationIconColor',
      'locationAddressColor',
      'searchBackgroundColor',
      'searchForegroundColor',
      'searchIconsColor',
      'secondaryTextColor',
      'shimmerColor',
      'loadingIndicatorColor',
    ];

    for (const columnName of colorColumns) {
      await queryRunner.changeColumn(
        'homepages',
        columnName,
        new TableColumn({
          name: columnName,
          type: 'varchar',
          length: '50',
          isNullable: false,
        }),
      );
    }
  }
}
