import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  OneToOne,
} from 'typeorm';
import { VendorDocument } from './vendor-document.entity';
import { VendorDetails } from './vendor-details.entity';

@Entity('vendors')
export class Vendor {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  keycloakUserId: string;

  @Column({ nullable: true })
  mobile?: string;

  @Column({ default: false })
  mobileIsVerified: boolean;

  @Column({ nullable: true, unique: true })
  email?: string;

  @Column({ default: false })
  emailIsVerified: boolean;

  @Column({ nullable: true })
  fullName?: string;

  // Relationship to vendor details
  @OneToOne(() => VendorDetails, (details) => details.vendor)
  details: VendorDetails;

  @OneToMany(() => VendorDocument, (document) => document.vendor)
  documents: VendorDocument[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
