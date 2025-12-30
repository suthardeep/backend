import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Generated,
} from 'typeorm';
import {
  SourceTypeEnum,
  TextAlignEnum,
  FontStyleEnum,
  DisplayTypeEnum,
  CtaTypeEnum,
  ActionTypeEnum,
  GradientDirectionEnum,
} from '../../../../common/src/enums/cms.enum';

// ===== JSON INTERFACES =====
export interface TextDecoration {
  color: string;
  align: TextAlignEnum;
  size: number;
  fontStyle: FontStyleEnum;
}

export interface TargetItem {
  id: string;
  name: string;
}

export interface CtaConfig {
  ctaType: CtaTypeEnum;
  label?: string;
  actionType: ActionTypeEnum;
  targets: TargetItem[]; // Future-proof: array of targets with id and name
}

export interface ContentCondition {
  field: string;
  operator: string;
  value: any;
}

export interface SelectedItem {
  id: string;
  name: string;
}

export interface ContentConfig {
  sourceType: SourceTypeEnum;
  selectionType: 'MANUAL' | 'CONDITION';
  selectedItems?: SelectedItem[]; // Array of items with id and name
  conditions?: ContentCondition[];
  limit?: number;
  sort?: string;
}

export interface DisplaySettings {
  displayType: DisplayTypeEnum;
  // Common
  autoPlay?: boolean;
  // SLIDER
  interval?: number;
  showDots?: boolean;
  showArrows?: boolean;
  // HORIZONTAL_LIST
  numberOfLines?: number;
  spacing?: number;
  itemWidth?: number;
  // GRID
  columnsMax?: number;
  rowsMax?: number;
  gridSpacing?: number;
}

export interface GradientStop {
  color: string;
  percentage: number;
}

export interface GradientConfig {
  stops: GradientStop[];
  direction: GradientDirectionEnum;
}

export interface SectionStyling {
  backgroundColor: string;
  hasGradient: boolean;
  gradientConfig?: GradientConfig;
  roundness: number;
  backgroundImageUrl?: string;
  hasTransparentBackground?: boolean;
}

@Entity('sections')
export class Section {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  @Generated('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  subtitle?: string;

  @Column({ type: 'enum', enum: SourceTypeEnum })
  sectionType: SourceTypeEnum;

  @Column({ type: 'text', nullable: true })
  logoUrl?: string;

  @Column({ type: 'json' })
  titleDecoration: TextDecoration;

  @Column({ type: 'json', nullable: true })
  subtitleDecoration?: TextDecoration;

  @Column({ type: 'json' })
  contentConfig: ContentConfig;

  @Column({ type: 'text' })
  actionApi: string;

  @Column({ type: 'json' })
  displaySettings: DisplaySettings;

  @Column({ type: 'json' })
  sectionStyling: SectionStyling;

  @Column({ type: 'boolean', default: false })
  hasCta: boolean;

  @Column({ type: 'json', nullable: true })
  ctaConfig?: CtaConfig;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
