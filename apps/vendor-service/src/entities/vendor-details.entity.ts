import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Vendor } from './vendor.entity';
import { VendorDocument } from './vendor-document.entity';

export enum NatureOfBusiness {
  MANUFACTURER = 'manufacturer',
  DISTRIBUTOR = 'distributor',
  WHOLESALER = 'wholesaler',
  RETAILER = 'retailer',
  SERVICE_PROVIDER = 'service_provider',
}

@Entity('vendor_details')
export class VendorDetails {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  vendorId: string;

  @OneToOne(() => Vendor, (vendor) => vendor.details)
  @JoinColumn({ name: 'vendorId' })
  vendor: Vendor;

  // Business Profile Fields
  @Column({ nullable: true })
  businessName?: string;

  @Column({ nullable: true })
  taxId?: string;

  @Column({ nullable: true })
  gstNumber?: string;

  @Column({ nullable: true })
  panNumber?: string;

  @Column({
    type: 'tinyint',
    default: 0,
    width: 1,
    transformer: {
      to: (value: boolean) => (value ? 1 : 0),
      from: (value: number) => value === 1,
    },
  })
  acceptedTC: boolean;

  @Column({
    type: 'tinyint',
    default: 0,
    width: 1,
    transformer: {
      to: (value: boolean) => (value ? 1 : 0),
      from: (value: number) => value === 1,
    },
  })
  hasGST: boolean;

  @Column({
    type: 'tinyint',
    default: 0,
    width: 1,
    transformer: {
      to: (value: boolean) => (value ? 1 : 0),
      from: (value: number) => value === 1,
    },
  })
  selfDeclared: boolean;

  // Brand Information (supports multiple brands)
  @Column({ type: 'json', nullable: true })
  brands?: Array<{
    brandName: string;
    natureOfBusiness: string;
    selectedCategories: string[];
    website?: string;
    socialMedia?: string;
    brandDocumentIds?: string[]; // Legacy: Media IDs for audit
    brandDocumentUrls?: string[]; // S3 URLs (primary storage)
  }>;

  // Banking Details
  @Column({ nullable: true })
  accountNumber?: string;

  @Column({ nullable: true })
  ifscCode?: string;

  @Column({ nullable: true })
  accountHolderName?: string;

  // Document References
  @Column({ nullable: true })
  panCardDocumentId?: string; // Business PAN card (legacy: Media ID for audit)

  @Column({ nullable: true })
  panCardDocumentUrl?: string; // Business PAN card (S3 URL - primary)

  @Column({ nullable: true })
  authorizedPersonPanCardId?: string; // Authorized person PAN card (legacy)

  @Column({ nullable: true })
  authorizedPersonPanCardUrl?: string; // Authorized person PAN card (S3 URL)

  @Column({ nullable: true })
  authorizedPersonAadharCardId?: string; // Authorized person Aadhar card (legacy)

  @Column({ nullable: true })
  authorizedPersonAadharCardUrl?: string; // Authorized person Aadhar card (S3 URL)

  @Column({ nullable: true })
  businessCertificateId?: string; // Legacy

  @Column({ nullable: true })
  businessCertificateUrl?: string; // S3 URL - primary

  @Column({ nullable: true })
  gstCertificateId?: string; // Legacy

  @Column({ nullable: true })
  gstCertificate?: string; // S3 URL - primary

  @Column({ nullable: true })
  bankProofDocumentId?: string; // Legacy

  @Column({ nullable: true })
  bankProofDocumentUrl?: string; // S3 URL - primary

  // Verification and Status Fields
  @Column({ default: 'pending' })
  verificationStatus: string;

  @Column({ default: 1 })
  onboardingStep: number;

  @Column({
    type: 'tinyint',
    default: 0,
    width: 1,
    transformer: {
      to: (value: boolean) => (value ? 1 : 0),
      from: (value: number) => value === 1,
    },
  })
  isCompleted: boolean;

  @Column({
    type: 'tinyint',
    default: 1,
    width: 1,
    transformer: {
      to: (value: boolean) => (value ? 1 : 0),
      from: (value: number) => value === 1,
    },
  })
  isActive: boolean;

  @Column({ nullable: true })
  submittedForVerificationAt?: Date;

  @Column({ nullable: true })
  verificationNotes?: string;

  @Column({ nullable: true })
  rejectionStep?: number;

  @Column({ type: 'json', nullable: true })
  rejectionReason?: {
    step: number;
    reason: string;
    failedField?: string;
    timestamp: Date;
    rejectedBy?: string;
  };

  @Column({ type: 'json', nullable: true })
  rejectionHistory?: Array<{
    step: number;
    reason: string;
    timestamp: Date;
    rejectedBy?: string;
    resolvedAt?: Date;
  }>;

  @Column({ nullable: true })
  lastRejectionAt?: Date;

  // Business Address
  @Column({ type: 'json', nullable: true })
  businessAddress?: {
    street: string;
    addressLine2?: string;
    city: string;
    state: string;
    pincode: string;
  };

  // Authorized Person Details
  @Column({ type: 'json', nullable: true })
  authorisedPersonDetails?: {
    name: string;
    mobileNumber: string;
    email: string;
    panCard: string;
    aadharCard: string;
  };

  @OneToMany(() => VendorDocument, (document) => document.vendorDetails)
  documents: VendorDocument[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
