// apps/media/src/dto/media-filter.dto.ts
import { IsOptional, IsString, IsNumber, Min, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { MediaType, MediaStatus } from '../enums/media.enum';

export class MediaFilterDto {
  @ApiProperty({ required: false, default: 1, description: 'Page number' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ required: false, default: 20, description: 'Items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number = 20;

  @ApiProperty({
    required: false,
    description: 'Filter by group (vendor-documents, category-images, etc.)',
  })
  @IsOptional()
  @IsString()
  group?: string;

  @ApiProperty({
    required: false,
    enum: MediaType,
    description: 'Filter by media type',
  })
  @IsOptional()
  @IsEnum(MediaType)
  type?: MediaType;

  @ApiProperty({
    required: false,
    description: 'Filter by associated entity ID',
  })
  @IsOptional()
  @IsString()
  associatedEntityId?: string;

  @ApiProperty({
    required: false,
    description:
      'Filter by uploader entity ID (vendor ID, customer ID, or admin ID)',
  })
  @IsOptional()
  @IsString()
  uploadedBy?: string;

  @ApiProperty({
    required: false,
    enum: ['vendor', 'customer', 'admin'],
    description: 'Filter by uploader type',
  })
  @IsOptional()
  @IsEnum(['vendor', 'customer', 'admin'])
  uploaderType?: 'vendor' | 'customer' | 'admin';

  @ApiProperty({
    required: false,
    description: 'Filter by vendor ID (convenience filter for vendor uploads)',
  })
  @IsOptional()
  @IsString()
  vendorId?: string;

  @ApiProperty({
    required: false,
    description:
      'Filter by customer ID (convenience filter for customer uploads)',
  })
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiProperty({
    required: false,
    description: 'Filter by SSO user ID (for audit/tracing purposes)',
  })
  @IsOptional()
  @IsString()
  ssoUserId?: string;

  @ApiProperty({
    required: false,
    enum: MediaStatus,
    description: 'Filter by status',
  })
  @IsOptional()
  @IsEnum(MediaStatus)
  status?: MediaStatus = MediaStatus.ACTIVE;
}
