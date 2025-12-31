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

  // Version management
  @Column({ type: 'varchar', length: 100 })
  version: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  versionName?: string;

  // Status & State Fields
  @Column({ type: 'boolean' })
  isActive: boolean;

  @Column({ type: 'boolean' })
  published: boolean;

  // Section management
  @Column({ type: 'json' })
  sections: string[];

  // Optional Metadata
  @Column({ type: 'varchar', length: 100, nullable: true })
  appStyling?: string;

  // Hero Styling (JSON)
  @Column({ type: 'json' })
  heroStyling: {
    primaryColor: string;
    secondaryColor: string;
    backgroundColor: string;
    hasGradient: boolean;
    gradientColors?: { color: string; opacity: number }[];
    backgroundImageUrl?: string;
    heroImage?: string;
  };

  // Coins Configuration
  @Column({ type: 'varchar', length: 100, nullable: true })
  coinType?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  coinBadgeColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  coinBackgroundColor?: string;

  // Color Configuration - Search Section
  @Column({ type: 'varchar', length: 50, nullable: true })
  searchTextColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  searchBackgroundColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  searchForegroundColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  searchIconColor?: string;

  // Color Configuration - Notification Section
  @Column({ type: 'varchar', length: 50, nullable: true })
  notificationIconColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  notificationIconDotColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  notificationBackgroundColor?: string;

  // Color Configuration - Location Section
  @Column({ type: 'varchar', length: 50, nullable: true })
  locationIconColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  locationTypeColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  locationAddressColor?: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
