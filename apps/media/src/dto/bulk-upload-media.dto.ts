// apps/media/src/dto/bulk-upload-media.dto.ts
import {
  IsOptional,
  IsString,
  IsObject,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { metadataTransform } from '../../../../common/src/utils/transform.utils';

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
    required: false,
    description: 'Logical group for all media files',
  })
  @IsOptional()
  @IsString()
  group?: string;

  @ApiProperty({
    required: false,
    description: 'Linked entity ID (product/vendor) for all files',
  })
  @IsOptional()
  @IsString()
  associatedEntityId?: string;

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
