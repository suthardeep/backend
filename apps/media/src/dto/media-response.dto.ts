// apps/media/src/dto/media-response.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { MediaType, UploaderType } from '../enums/media.enum';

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

  @ApiProperty({ description: 'Total count' })
  total: number;

  @ApiProperty({ description: 'Current page' })
  page: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;

  @ApiProperty({ description: 'Total pages' })
  totalPages: number;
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
