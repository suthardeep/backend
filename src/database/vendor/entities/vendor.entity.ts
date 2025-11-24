import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { VendorDocument } from './vendor-document.entity';

@Entity('vendors')
export class Vendor {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  keycloakUserId: string;

  @Column({ nullable: true })
  businessName?: string;

  @Column({ nullable: true })
  email?: string;

  @Column({ nullable: true })
  fullName?: string;

  @Column({ nullable: true })
  taxId?: string;

  @Column({ nullable: true })
  gstNumber?: string;

  @Column({ nullable: true })
  panNumber?: string;

  @Column({ default: 'pending' })
  verificationStatus: string;

  @Column({ default: 1 })
  onboardingStep: number;

  @Column({ type: 'json', nullable: true })
  businessAddress?: {
    street: string;
    city: string;
    state: string;
    pincode: string;
  };

  @Column({ default: false })
  isCompleted: boolean;

  @Column({ default: true })
  isActive: boolean;

  @Column({ nullable: true })
  submittedForVerificationAt?: Date;

  @Column({ nullable: true })
  verificationNotes?: string;

  @OneToMany(() => VendorDocument, (document) => document.vendor)
  documents: VendorDocument[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
