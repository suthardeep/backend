// apps/media/src/dto/bulk-upload-media.dto.ts
import {
  IsOptional,
  IsEnum,
  IsObject,
  IsArray,
  ValidateNested,
  IsString,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { metadataTransform } from '../../../../common/src/utils/transform.utils';
import { MediaGroup } from '../../../../common/src/enums/media-group.enum';

export class PerFileMetadata {
  @ApiProperty({ description: 'Original filename to match metadata' })
  @IsString()
  filename: string;

  @ApiProperty({ description: 'Metadata specific to this file' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class BulkUploadMediaDto {
  @ApiProperty({
    required: true,
    enum: Object.values(MediaGroup),
    description:
      'Media group for all files. Validates against user permissions.',
    example: MediaGroup.VENDOR_DOCUMENTS,
  })
  @IsEnum(MediaGroup, {
    message: `Group must be one of: ${Object.values(MediaGroup).join(', ')}`,
  })
  group: MediaGroup;

  // Note: associatedEntityId removed - will be set during form submission

  @ApiProperty({
    required: false,
    description: 'Shared metadata applied to all files',
  })
  @IsOptional()
  @IsObject()
  @Transform(metadataTransform)
  metadata?: Record<string, any>;

  @ApiProperty({
    required: false,
    description: 'Per-file metadata array (JSON string)',
    type: String,
  })
  @IsOptional()
  @Transform(metadataTransform)
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PerFileMetadata)
  perFileMetadata?: PerFileMetadata[];
}
