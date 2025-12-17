import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum ReturnPolicyType {
  NO_RETURN = 'NO_RETURN',
  RETURN_ONLY = 'RETURN_ONLY',
  REPLACE_ONLY = 'REPLACE_ONLY',
  RETURN_REPLACE = 'RETURN_REPLACE',
  SERVICE_CENTER = 'SERVICE_CENTER',
}

@Entity('categories')
@Index('idx_parent_id', ['parentId'])
@Index('idx_slug_parent', ['slug', 'parentId'], { unique: true })
export class Category {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255 })
  slug: string;

  @Column({ type: 'uuid', nullable: true })
  parentId: string | null;

  @Column({ type: 'varchar', length: 1000 })
  fullPath: string;

  @Column({ type: 'int', default: 0 })
  level: number;

  @Column({ type: 'json', nullable: true })
  images: string[] | null;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'uuid', nullable: true })
  createdByAdminId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
