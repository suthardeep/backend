// apps/media/src/dto/upload-media.dto.ts
import { IsEnum, IsOptional, IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import {
  MediaType,
  UploaderType,
  PlatformType,
} from '../../../../common/src/enums';

export class UploadMediaDto {
  @ApiProperty({
    required: false,
    enum: MediaType,
    description: 'Media type (optional,  )',
    example: MediaType.IMAGE,
  })
  @IsEnum(MediaType)
  @IsOptional()
  type?: MediaType;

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
    enum: PlatformType,
    description: 'Platform type (vendor, admin, warehouse, customer)',
    example: PlatformType.VENDOR,
  })
  @IsEnum(PlatformType)
  @IsNotEmpty()
  platformType: PlatformType;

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
    required: false,
    description: 'File size in bytes as string (optional)',
    example: '1024',
  })
  @IsString()
  @IsOptional()
  size?: string;

  // Note: userId is auto-resolved from bearer token; file is handled by @UploadedFile() decorator
}
