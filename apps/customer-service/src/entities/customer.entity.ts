import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('customers')
export class Customer {
  @PrimaryColumn()
  id: string; // Same as keycloakUserId

  @Column({ nullable: true })
  email?: string;

  @Column({ nullable: true })
  fullName?: string;

  @Column({ nullable: true })
  profileImageUrl?: string;

  // Referral tracking fields (synced from SSO)
  @Column({ nullable: true })
  referralCode?: string; // User's own referral code

  @Column({ nullable: true })
  referredByCode?: string; // Code they used during signup

  @Column({ default: 0 })
  referralCount: number; // Total successful referrals

  @Column({ default: false })
  isCompleted: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
