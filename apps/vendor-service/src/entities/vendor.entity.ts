import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  OneToOne,
} from 'typeorm';

import { VendorDetails } from './vendor-details.entity';

@Entity('vendors')
export class Vendor {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  keycloakUserId: string;

  @Column({ nullable: true })
  mobile?: string;

  @Column({
    type: 'tinyint',
    default: 0,
    width: 1,
    transformer: {
      to: (value: boolean) => (value ? 1 : 0),
      from: (value: number) => value === 1,
    },
  })
  mobileIsVerified: boolean;

  @Column({ nullable: true, unique: true })
  email?: string;

  @Column({
    type: 'tinyint',
    default: 0,
    width: 1,
    transformer: {
      to: (value: boolean) => (value ? 1 : 0),
      from: (value: number) => value === 1,
    },
  })
  emailIsVerified: boolean;

  @Column({ nullable: true })
  fullName?: string;

  // Relationship to vendor details
  @OneToOne(() => VendorDetails, (details) => details.vendor)
  details: VendorDetails;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
