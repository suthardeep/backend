import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Generated,
} from 'typeorm';
import { PlatformEnum } from '../../../../common/src/enums/cms.enum';

@Entity('homepages')
export class Homepage {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  @Generated('uuid')
  id: string;

  @Column({ type: 'enum', enum: PlatformEnum })
  platform: PlatformEnum;

  @Column({ type: 'text', nullable: true })
  heroImage?: string;

  // Intro Section Colors
  @Column({ type: 'varchar', length: 100, nullable: true })
  appStyling?: string;

  @Column({ type: 'varchar', length: 50 })
  searchColor: string;

  @Column({ type: 'varchar', length: 50 })
  textColor: string;

  @Column({ type: 'varchar', length: 50 })
  primaryColor: string;

  @Column({ type: 'varchar', length: 50 })
  secondaryColor: string;

  // Background Section Colors
  @Column({ type: 'varchar', length: 50 })
  backgroundColor: string;

  @Column({ type: 'varchar', length: 50 })
  imageBgColor: string;

  // Notification Section Colors
  @Column({ type: 'varchar', length: 50 })
  notificationIconColor: string;

  @Column({ type: 'varchar', length: 50 })
  notificationTextColor: string;

  @Column({ type: 'varchar', length: 50 })
  notificationBackgroundColor: string;

  @Column({ type: 'varchar', length: 50 })
  notificationImageBgColor: string;

  // Location Section Colors
  @Column({ type: 'varchar', length: 50 })
  locationChangeColor: string;

  @Column({ type: 'varchar', length: 50 })
  locationCtaModalColor: string;

  @Column({ type: 'varchar', length: 50 })
  locationIconColor: string;

  @Column({ type: 'varchar', length: 50 })
  locationAddressColor: string;

  // Additional FoodBoss colors
  @Column({ type: 'varchar', length: 50 })
  searchBackgroundColor: string;

  @Column({ type: 'varchar', length: 50 })
  searchForegroundColor: string;

  @Column({ type: 'varchar', length: 50 })
  searchIconsColor: string;

  @Column({ type: 'varchar', length: 50 })
  secondaryTextColor: string;

  @Column({ type: 'varchar', length: 50 })
  shimmerColor: string;

  @Column({ type: 'varchar', length: 50 })
  loadingIndicatorColor: string;

  // Section management
  @Column({ type: 'json' })
  sections: string[];

  // Version management
  @Column({ type: 'varchar', length: 100 })
  version: string;

  // State/Zone filtering
  @Column({ type: 'varchar', length: 100, nullable: true })
  stateId?: string;

  // Priority flag
  @Column({ type: 'boolean', default: false })
  isPriority: boolean;

  // Status
  @Column({ type: 'enum', enum: ['DRAFT', 'PUBLISHED'], default: 'PUBLISHED' })
  status: string;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
