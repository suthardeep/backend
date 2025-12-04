import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Vendor } from './vendor.entity';
import { VendorDetails } from './vendor-details.entity';

export enum DocumentType {
  GST_CERTIFICATE = 'gst_certificate',
  PAN_CARD = 'pan_card',
  BUSINESS_LICENSE = 'business_license',
  ADDRESS_PROOF = 'address_proof',
  BANK_STATEMENT = 'bank_statement',
  OTHER = 'other',
}

@Entity('vendor_documents')
export class VendorDocument {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  vendorId: string;

  @Column()
  vendorDetailsId: string;

  @ManyToOne(() => Vendor, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'vendorId' })
  vendor: Vendor;

  @ManyToOne(() => VendorDetails, (details) => details.documents, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'vendorDetailsId' })
  vendorDetails: VendorDetails;

  @Column({
    type: 'enum',
    enum: DocumentType,
  })
  documentType: DocumentType;

  @Column()
  fileName: string;

  @Column()
  filePath: string;

  @Column({ nullable: true })
  mimeType?: string;

  @Column({ type: 'bigint' })
  fileSize: number;

  @Column({ default: 'pending_review' })
  verificationStatus: string; // pending_review, approved, rejected

  @Column({ nullable: true })
  rejectionReason?: string;

  @CreateDateColumn()
  uploadedAt: Date;
}
