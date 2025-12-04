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
    description: 'Filter by uploader user ID',
  })
  @IsOptional()
  @IsString()
  uploadedBy?: string;

  @ApiProperty({
    required: false,
    enum: MediaStatus,
    description: 'Filter by status',
  })
  @IsOptional()
  @IsEnum(MediaStatus)
  status?: MediaStatus = MediaStatus.ACTIVE;
}
