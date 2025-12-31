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

  // Coins Configuration (JSON)
  @Column({ type: 'json', nullable: true })
  coins?: {
    coinType: string;
    coinBadgeColor: string;
    backgroundColor: string;
  };

  // Optional Color Fields - Search Section
  @Column({ type: 'varchar', length: 50, nullable: true })
  searchColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  searchBackgroundColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  searchForegroundColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  searchIconsColor?: string;

  // Optional Color Fields - Text Colors
  @Column({ type: 'varchar', length: 50, nullable: true })
  textColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  secondaryTextColor?: string;

  // Optional Color Fields - Background Colors
  @Column({ type: 'varchar', length: 50, nullable: true })
  backgroundColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  imageBgColor?: string;

  // Optional Color Fields - Notification Section
  @Column({ type: 'varchar', length: 50, nullable: true })
  notificationIconColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  notificationTextColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  notificationBackgroundColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  notificationImageBgColor?: string;

  // Optional Color Fields - Location Section
  @Column({ type: 'varchar', length: 50, nullable: true })
  locationChangeColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  locationCtaModalColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  locationIconColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  locationAddressColor?: string;

  // Optional Color Fields - UI Elements
  @Column({ type: 'varchar', length: 50, nullable: true })
  shimmerColor?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  loadingIndicatorColor?: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
