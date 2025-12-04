import { MigrationInterface, QueryRunner } from 'typeorm';

export class VendorTableRestructure1733250000000 implements MigrationInterface {
  name = 'VendorTableRestructure1733250000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Step 1: Add new authentication fields to vendors table
    await queryRunner.query(`
      ALTER TABLE \`vendors\`
      ADD COLUMN \`mobile\` varchar(255) NULL,
      ADD COLUMN \`mobileIsVerified\` tinyint NOT NULL DEFAULT 0,
      ADD COLUMN \`emailIsVerified\` tinyint NOT NULL DEFAULT 0
    `);

    // Step 2: Add unique constraint to keycloakUserId
    await queryRunner.query(`
      ALTER TABLE \`vendors\`
      ADD CONSTRAINT \`UQ_vendor_keycloak_user_id\` UNIQUE (\`keycloakUserId\`)
    `);

    // Step 3: Create vendor_details table
    await queryRunner.query(`
      CREATE TABLE \`vendor_details\` (
        \`id\` varchar(36) NOT NULL,
        \`vendorId\` varchar(36) NOT NULL,
        \`businessName\` varchar(255) NULL,
        \`taxId\` varchar(255) NULL,
        \`gstNumber\` varchar(255) NULL,
        \`panNumber\` varchar(255) NULL,
        \`acceptedTC\` tinyint NOT NULL DEFAULT 0,
        \`hasGST\` tinyint NOT NULL DEFAULT 0,
        \`selfDeclared\` tinyint NOT NULL DEFAULT 0,
        \`brandName\` varchar(255) NULL,
        \`natureOfBusiness\` varchar(255) NULL,
        \`brandOwnerType\` varchar(255) NULL,
        \`selectedCategory\` varchar(255) NULL,
        \`website\` varchar(255) NULL,
        \`socialMedia\` varchar(255) NULL,
        \`accountNumber\` varchar(255) NULL,
        \`ifscCode\` varchar(255) NULL,
        \`accountHolderName\` varchar(255) NULL,
        \`panCardDocumentId\` varchar(255) NULL,
        \`businessCertificateId\` varchar(255) NULL,
        \`gstCertificateId\` varchar(255) NULL,
        \`brandDocumentId\` varchar(255) NULL,
        \`bankProofDocumentId\` varchar(255) NULL,
        \`verificationStatus\` varchar(255) NOT NULL DEFAULT 'pending',
        \`onboardingStep\` int NOT NULL DEFAULT 1,
        \`isCompleted\` tinyint NOT NULL DEFAULT 0,
        \`isActive\` tinyint NOT NULL DEFAULT 1,
        \`submittedForVerificationAt\` datetime NULL,
        \`verificationNotes\` text NULL,
        \`rejectionStep\` int NULL,
        \`rejectionReason\` json NULL,
        \`rejectionHistory\` json NULL,
        \`lastRejectionAt\` datetime NULL,
        \`businessAddress\` json NULL,
        \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`UQ_vendor_details_vendor_id\` (\`vendorId\`),
        CONSTRAINT \`FK_vendor_details_vendor_id\` FOREIGN KEY (\`vendorId\`) REFERENCES \`vendors\` (\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB
    `);

    // Step 4: Migrate data from vendors to vendor_details
    await queryRunner.query(`
      INSERT INTO \`vendor_details\` (
        \`id\`, \`vendorId\`, \`businessName\`, \`taxId\`, \`gstNumber\`, \`panNumber\`,
        \`acceptedTC\`, \`hasGST\`, \`selfDeclared\`, \`brandName\`, \`natureOfBusiness\`,
        \`brandOwnerType\`, \`selectedCategory\`, \`website\`, \`socialMedia\`,
        \`accountNumber\`, \`ifscCode\`, \`accountHolderName\`,
        \`panCardDocumentId\`, \`businessCertificateId\`, \`gstCertificateId\`,
        \`brandDocumentId\`, \`bankProofDocumentId\`, \`verificationStatus\`,
        \`onboardingStep\`, \`isCompleted\`, \`isActive\`, \`submittedForVerificationAt\`,
        \`verificationNotes\`, \`rejectionStep\`, \`rejectionReason\`,
        \`rejectionHistory\`, \`lastRejectionAt\`, \`businessAddress\`,
        \`createdAt\`, \`updatedAt\`
      )
      SELECT
        UUID() as \`id\`, \`id\` as \`vendorId\`, \`businessName\`, \`taxId\`, \`gstNumber\`, \`panNumber\`,
        \`acceptedTC\`, \`hasGST\`, \`selfDeclared\`, \`brandName\`, \`natureOfBusiness\`,
        \`brandOwnerType\`, \`selectedCategory\`, \`website\`, \`socialMedia\`,
        \`accountNumber\`, \`ifscCode\`, \`accountHolderName\`,
        \`panCardDocumentId\`, \`businessCertificateId\`, \`gstCertificateId\`,
        \`brandDocumentId\`, \`bankProofDocumentId\`, \`verificationStatus\`,
        \`onboardingStep\`, \`isCompleted\`, \`isActive\`, \`submittedForVerificationAt\`,
        \`verificationNotes\`, \`rejectionStep\`, \`rejectionReason\`,
        \`rejectionHistory\`, \`lastRejectionAt\`, \`businessAddress\`,
        \`createdAt\`, \`updatedAt\`
      FROM \`vendors\`
    `);

    // Step 5: Add vendorDetailsId to vendor_documents table
    await queryRunner.query(`
      ALTER TABLE \`vendor_documents\`
      ADD COLUMN \`vendorDetailsId\` varchar(36) NULL
    `);

    // Step 6: Populate vendorDetailsId in vendor_documents
    await queryRunner.query(`
      UPDATE \`vendor_documents\` vd
      JOIN \`vendor_details\` vdet ON vd.\`vendorId\` = vdet.\`vendorId\`
      SET vd.\`vendorDetailsId\` = vdet.\`id\`
    `);

    // Step 7: Add foreign key constraint for vendor_documents -> vendor_details
    await queryRunner.query(`
      ALTER TABLE \`vendor_documents\`
      ADD CONSTRAINT \`FK_vendor_documents_vendor_details\`
      FOREIGN KEY (\`vendorDetailsId\`) REFERENCES \`vendor_details\` (\`id\`) ON DELETE CASCADE
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Reverse the migration steps

    // Drop foreign key constraint
    await queryRunner.query(`
      ALTER TABLE \`vendor_documents\`
      DROP FOREIGN KEY \`FK_vendor_documents_vendor_details\`
    `);

    // Remove vendorDetailsId column
    await queryRunner.query(`
      ALTER TABLE \`vendor_documents\`
      DROP COLUMN \`vendorDetailsId\`
    `);

    // Migrate data back from vendor_details to vendors
    await queryRunner.query(`
      UPDATE \`vendors\` v
      JOIN \`vendor_details\` vd ON v.\`id\` = vd.\`vendorId\`
      SET
        v.\`businessName\` = vd.\`businessName\`,
        v.\`taxId\` = vd.\`taxId\`,
        v.\`gstNumber\` = vd.\`gstNumber\`,
        v.\`panNumber\` = vd.\`panNumber\`,
        v.\`acceptedTC\` = vd.\`acceptedTC\`,
        v.\`hasGST\` = vd.\`hasGST\`,
        v.\`selfDeclared\` = vd.\`selfDeclared\`,
        v.\`brandName\` = vd.\`brandName\`,
        v.\`natureOfBusiness\` = vd.\`natureOfBusiness\`,
        v.\`brandOwnerType\` = vd.\`brandOwnerType\`,
        v.\`selectedCategory\` = vd.\`selectedCategory\`,
        v.\`website\` = vd.\`website\`,
        v.\`socialMedia\` = vd.\`socialMedia\`,
        v.\`accountNumber\` = vd.\`accountNumber\`,
        v.\`ifscCode\` = vd.\`ifscCode\`,
        v.\`accountHolderName\` = vd.\`accountHolderName\`,
        v.\`panCardDocumentId\` = vd.\`panCardDocumentId\`,
        v.\`businessCertificateId\` = vd.\`businessCertificateId\`,
        v.\`gstCertificateId\` = vd.\`gstCertificateId\`,
        v.\`brandDocumentId\` = vd.\`brandDocumentId\`,
        v.\`bankProofDocumentId\` = vd.\`bankProofDocumentId\`,
        v.\`verificationStatus\` = vd.\`verificationStatus\`,
        v.\`onboardingStep\` = vd.\`onboardingStep\`,
        v.\`isCompleted\` = vd.\`isCompleted\`,
        v.\`isActive\` = vd.\`isActive\`,
        v.\`submittedForVerificationAt\` = vd.\`submittedForVerificationAt\`,
        v.\`verificationNotes\` = vd.\`verificationNotes\`,
        v.\`rejectionStep\` = vd.\`rejectionStep\`,
        v.\`rejectionReason\` = vd.\`rejectionReason\`,
        v.\`rejectionHistory\` = vd.\`rejectionHistory\`,
        v.\`lastRejectionAt\` = vd.\`lastRejectionAt\`,
        v.\`businessAddress\` = vd.\`businessAddress\`
    `);

    // Drop vendor_details table
    await queryRunner.query(`DROP TABLE \`vendor_details\``);

    // Remove unique constraint from vendors table
    await queryRunner.query(`
      ALTER TABLE \`vendors\`
      DROP INDEX \`UQ_vendor_keycloak_user_id\`
    `);

    // Remove new authentication fields from vendors table
    await queryRunner.query(`
      ALTER TABLE \`vendors\`
      DROP COLUMN \`mobile\`,
      DROP COLUMN \`mobileIsVerified\`,
      DROP COLUMN \`emailIsVerified\`
    `);
  }
}
