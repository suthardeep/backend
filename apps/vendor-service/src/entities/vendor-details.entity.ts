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

  @Column({ default: false })
  acceptedTC: boolean;

  @Column({ default: false })
  hasGST: boolean;

  @Column({ default: false })
  selfDeclared: boolean;

  // Brand Information
  @Column({ nullable: true })
  brandName?: string;

  @Column({ nullable: true })
  natureOfBusiness?: string;

  @Column({ nullable: true })
  brandOwnerType?: string;

  @Column({ nullable: true })
  selectedCategory?: string;

  @Column({ nullable: true })
  website?: string;

  @Column({ nullable: true })
  socialMedia?: string;

  // Banking Details
  @Column({ nullable: true })
  accountNumber?: string;

  @Column({ nullable: true })
  ifscCode?: string;

  @Column({ nullable: true })
  accountHolderName?: string;

  // Document References
  @Column({ nullable: true })
  panCardDocumentId?: string;

  @Column({ nullable: true })
  businessCertificateId?: string;

  @Column({ nullable: true })
  gstCertificateId?: string;

  @Column({ nullable: true })
  brandDocumentId?: string;

  @Column({ nullable: true })
  bankProofDocumentId?: string;

  // Verification and Status Fields
  @Column({ default: 'pending' })
  verificationStatus: string;

  @Column({ default: 1 })
  onboardingStep: number;

  @Column({ default: false })
  isCompleted: boolean;

  @Column({ default: true })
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

  @OneToMany(() => VendorDocument, (document) => document.vendorDetails)
  documents: VendorDocument[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
