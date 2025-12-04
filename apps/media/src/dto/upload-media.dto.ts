// apps/media/src/dto/upload-media.dto.ts
import { IsOptional, IsString, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { metadataTransform } from '../../../../common/src/utils/transform.utils';

export class UploadMediaDto {
  @ApiProperty({ required: false, description: 'Logical group for media' })
  @IsOptional()
  @IsString()
  group?: string;

  @ApiProperty({
    required: false,
    description: 'Linked entity ID (product/vendor)',
  })
  @IsOptional()
  @IsString()
  associatedEntityId?: string;

  @ApiProperty({ required: false, description: 'Additional metadata payload' })
  @IsOptional()
  @IsObject()
  @Transform(metadataTransform)
  metadata?: Record<string, any>;

  // Note: file is handled by @UploadedFile() decorator in controller
  // No need to include it in DTO as it causes type conflicts
}
