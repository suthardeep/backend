// apps/media/src/dto/bulk-upload-media.dto.ts
import { IsEnum, IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { UploaderType, PlatformType } from '../../../../common/src/enums';

export class BulkUploadMediaDto {
  @ApiProperty({
    required: true,
    enum: UploaderType,
    description: 'Uploader type/role',
    example: UploaderType.VENDOR,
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
    description: 'Group/folder name for organizing media',
    example: 'vendor-documents',
  })
  @IsString()
  @IsNotEmpty()
  group: string;

  @ApiProperty({
    required: false,
    description: 'Maximum file size in bytes (optional, applies to all files)',
    example: '5242880',
  })
  @IsString()
  @IsOptional()
  size?: string;
}
