// apps/media/src/dto/upload-media.dto.ts
import { IsEnum, IsOptional, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { metadataTransform } from '../../../../common/src/utils/transform.utils';
import { MediaGroup } from '../../../../common/src/enums/media-group.enum';

export class UploadMediaDto {
  @ApiProperty({
    required: true,
    enum: Object.values(MediaGroup),
    description:
      'Media group for organized storage. Validates against user permissions.',
    example: MediaGroup.VENDOR_DOCUMENTS,
  })
  @IsEnum(MediaGroup, {
    message: `Group must be one of: ${Object.values(MediaGroup).join(', ')}`,
  })
  group: MediaGroup;

  @ApiProperty({
    required: false,
    description: 'Optional metadata for the uploaded file',
    example: { documentType: 'pan_card', step: 'personal_details' },
  })
  @IsOptional()
  @IsObject()
  @Transform(metadataTransform)
  metadata?: Record<string, any>;

  // Note: file is handled by @UploadedFile() decorator in controller
  // All other fields (uploadedBy, ssoUserId, associatedEntityId, file size, media type) are auto-handled
}
