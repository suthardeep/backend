// apps/media/src/dto/media-response.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import {
  MediaType,
  UploaderType,
  PlatformType,
} from '../../../../common/src/enums';
import { PaginationMetaDto } from '../../../../common/src/dto/pagination-response.dto';

export class MediaResponseDto {
  @ApiProperty({ description: 'Media file ID' })
  id: string;

  @ApiProperty({ description: 'Original filename' })
  originalName: string;

  @ApiProperty({ description: 'S3 key/filename' })
  fileName: string;

  @ApiProperty({ description: 'Full S3 URL' })
  s3Url: string;

  @ApiProperty({ description: 'MIME type' })
  mimeType: string;

  @ApiProperty({ description: 'File size in bytes' })
  fileSize: number;

  @ApiProperty({ enum: MediaType, description: 'Media type' })
  type: MediaType;

  @ApiProperty({ description: 'Group/folder name', nullable: true })
  group: string | null;

  @ApiProperty({
    enum: PlatformType,
    description: 'Platform type',
    nullable: true,
  })
  platformType: PlatformType | null;

  @ApiProperty({ description: 'Uploader user/entity ID' })
  uploadedBy: string;

  @ApiProperty({
    enum: UploaderType,
    description: 'Uploader type',
  })
  uploaderType: UploaderType;

  @ApiProperty({ description: 'Upload timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: Date;
}

export class MediaListResponseDto {
  @ApiProperty({ type: [MediaResponseDto], description: 'Media files' })
  data: MediaResponseDto[];

  @ApiProperty({ description: 'Pagination metadata' })
  meta: PaginationMetaDto;
}

export class MediaUploadResponseDto {
  @ApiProperty({ description: 'Media file ID' })
  id: string;

  @ApiProperty({ description: 'S3 URL' })
  url: string;

  @ApiProperty({ enum: MediaType, description: 'Media type' })
  type: MediaType;

  @ApiProperty({ description: 'Group/folder name', nullable: true })
  group: string | null;

  @ApiProperty({ description: 'File size in bytes' })
  fileSize: number;

  @ApiProperty({ description: 'MIME type' })
  mimeType: string;
}

export class BulkUploadResponseDto {
  @ApiProperty({
    description: 'Successfully uploaded media files',
    type: [MediaResponseDto],
  })
  succeeded: MediaResponseDto[];

  @ApiProperty({
    description: 'Files that failed to upload',
    type: 'array',
    example: [
      { file: 'image.jpg', error: 'File too large' },
      { file: 'document.pdf', error: 'Unsupported file type' },
    ],
  })
  failed: Array<{ file: string; error: string }>;

  @ApiProperty({
    description: 'Total number of files processed',
    example: 10,
  })
  total: number;

  @ApiProperty({
    description: 'Number of successfully uploaded files',
    example: 8,
  })
  successCount: number;

  @ApiProperty({
    description: 'Number of failed uploads',
    example: 2,
  })
  failureCount: number;
}
