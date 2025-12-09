// apps/media/src/dto/upload-media.dto.ts
import { IsEnum, IsOptional, IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { MediaType, UploaderType } from '../enums/media.enum';

export class UploadMediaDto {
  @ApiProperty({
    required: true,
    enum: MediaType,
    description: 'Media type (image, document, video)',
    example: MediaType.IMAGE,
  })
  @IsEnum(MediaType)
  @IsNotEmpty()
  type: MediaType;

  @ApiProperty({
    required: true,
    enum: UploaderType,
    description: 'Uploader type/role',
    example: UploaderType.CUSTOMER,
  })
  @IsEnum(UploaderType)
  @IsNotEmpty()
  uploader: UploaderType;
  @ApiProperty({
    required: true,
    description:
      'Group/folder name for organizing media (e.g., vendor-documents, products)',
    example: 'vendor-documents',
  })
  @IsString()
  @IsNotEmpty()
  group: string;

  @ApiProperty({
    required: true,
    description: 'File size in bytes as string',
    example: '1024',
  })
  @IsString()
  @IsNotEmpty()
  size: string;

  @ApiProperty({
    required: false,
    description: 'User ID',
    example: 'user-uuid',
  })
  @IsOptional()
  @IsString()
  userId?: string;

  // Note: file is handled by @UploadedFile() decorator in controller
}
