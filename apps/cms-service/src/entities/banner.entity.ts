import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Generated,
} from 'typeorm';
import {
  PlatformEnum,
  BannerRatioEnum,
  BannerTypeEnum,
} from '../../../../common/src/enums/cms.enum';
import { CtaConfig } from './section.entity';
import { ScreenTypeEnum } from '../../../../common/src/enums/cms.enum';

@Entity('banners')
export class Banner {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  @Generated('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'enum', enum: PlatformEnum })
  platform: PlatformEnum;

  @Column({
    type: 'enum',
    enum: BannerTypeEnum,
    default: BannerTypeEnum.ORGANIC,
  })
  bannerType: BannerTypeEnum;

  // Targeting
  @Column({ type: 'enum', enum: ScreenTypeEnum })
  screenType: ScreenTypeEnum;

  @Column({ type: 'int', default: 0 })
  displayIndex: number;

  @Column({ type: 'json', nullable: true })
  stateIds?: string[];

  // Scheduling
  @Column({ type: 'timestamp' })
  startTime: Date;

  @Column({ type: 'timestamp' })
  endTime: Date;

  // Visual
  @Column({ type: 'enum', enum: BannerRatioEnum })
  ratio: BannerRatioEnum;

  @Column({ type: 'int', default: 0 })
  roundness: number;

  @Column({ type: 'text' })
  mediaUrl: string;

  @Column({ type: 'enum', enum: ['IMAGE', 'VIDEO'], default: 'IMAGE' })
  mediaType: 'IMAGE' | 'VIDEO';

  // CTA Configuration (same as Section)
  @Column({ type: 'json' })
  ctaConfig: CtaConfig;

  // Management
  @Column({ type: 'int', nullable: true })
  rank?: number;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @Column({ type: 'text', nullable: true })
  note?: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
