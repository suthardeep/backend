// apps/media/src/dto/bulk-upload-response.dto.ts
import { ApiProperty } from '@nestjs/swagger';

export class BulkUploadFileResult {
  @ApiProperty({ description: 'Media file ID if successful' })
  id?: string;

  @ApiProperty({ description: 'Original filename' })
  originalName: string;

  @ApiProperty({ description: 'S3 URL if upload successful' })
  url?: string;

  @ApiProperty({ description: 'File type if upload successful' })
  type?: string;

  @ApiProperty({ description: 'File group' })
  group?: string;

  @ApiProperty({ description: 'Associated entity ID' })
  associatedEntityId?: string;

  @ApiProperty({ description: 'File size in bytes' })
  fileSize?: number;

  @ApiProperty({ description: 'MIME type' })
  mimeType?: string;

  @ApiProperty({ description: 'Whether this file upload was successful' })
  success: boolean;

  @ApiProperty({ description: 'Error message if upload failed' })
  error?: string;
}

export class BulkUploadResponseDto {
  @ApiProperty({ description: 'Overall operation success' })
  success: boolean;

  @ApiProperty({ description: 'Total number of files attempted' })
  totalFiles: number;

  @ApiProperty({ description: 'Number of successfully uploaded files' })
  successCount: number;

  @ApiProperty({ description: 'Number of failed uploads' })
  failureCount: number;

  @ApiProperty({
    description: 'Results for each file',
    type: [BulkUploadFileResult],
  })
  results: BulkUploadFileResult[];

  @ApiProperty({
    description: 'General errors not related to specific files',
    type: [String],
  })
  errors: string[];
}
