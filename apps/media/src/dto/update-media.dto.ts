import { IsOptional, IsString, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { metadataTransform } from '../../../../common/src/utils/transform.utils';

export class UpdateMediaDto {
  @ApiProperty({
    required: false,
    description: 'Update the entity association for this media file',
    example: 'product-uuid-456',
  })
  @IsOptional()
  @IsString()
  associatedEntityId?: string;

  @ApiProperty({
    required: false,
    description: 'Update the logical group for this media file',
    example: 'product-images',
  })
  @IsOptional()
  @IsString()
  group?: string;

  @ApiProperty({
    required: false,
    description: 'Update or merge metadata for this media file',
    example: { category: 'thumbnail', order: 2 },
  })
  @IsOptional()
  @IsObject()
  @Transform(metadataTransform)
  metadata?: Record<string, any>;
}
