import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdatePermissionActionReadToAdd1734257000000
    implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Step 1: Update permission names from .read to .add
        await queryRunner.query(`
      UPDATE permissions 
      SET name = REPLACE(name, '.read', '.add') 
      WHERE name LIKE '%.read'
    `);

        // Step 2: Update all existing READ action values to ADD
        await queryRunner.query(`
      UPDATE permissions 
      SET action = 'ADD' 
      WHERE action = 'READ'
    `);

        // Step 3: Alter the enum to replace READ with ADD
        await queryRunner.query(`
      ALTER TABLE permissions 
      MODIFY COLUMN action ENUM('VIEW', 'ADD', 'EDIT', 'DELETE') NOT NULL
    `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Revert: Restore original enum first
        await queryRunner.query(`
      ALTER TABLE permissions 
      MODIFY COLUMN action ENUM('VIEW', 'READ', 'EDIT', 'DELETE') NOT NULL
    `);

        // Revert: Change ADD action back to READ
        await queryRunner.query(`
      UPDATE permissions 
      SET action = 'READ' 
      WHERE action = 'ADD'
    `);

        // Revert: Change permission names from .add back to .read
        await queryRunner.query(`
      UPDATE permissions 
      SET name = REPLACE(name, '.add', '.read') 
      WHERE name LIKE '%.add'
    `);
    }
}
