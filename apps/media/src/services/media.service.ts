// apps/media/src/services/media.service.ts
import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { MediaFile, MediaType, MediaStatus } from '../entities/media.entity';
import { S3Service } from './s3.service';
import { UploadMediaDto } from '../dto/upload-media.dto';
import { BulkUploadMediaDto } from '../dto/bulk-upload-media.dto';
import { MediaFilterDto } from '../dto/media-filter.dto';
import {
  MediaListResponseDto,
  MediaResponseDto,
} from '../dto/media-response.dto';
import {
  BulkUploadResponseDto,
  BulkUploadFileResult,
} from '../dto/bulk-upload-response.dto';
import {
  hasIncludesMethod,
  hasJoinMethod,
} from '../../../../common/src/utils/error.utils';

@Injectable()
export class MediaService {
  constructor(
    @InjectRepository(MediaFile)
    private readonly mediaRepo: Repository<MediaFile>,
    private readonly s3Service: S3Service,
  ) {}

  async uploadFile(
    file: Express.Multer.File,
    uploadDto: UploadMediaDto,
    userId: string,
  ): Promise<MediaFile> {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    this.validateFile(file);

    const group = uploadDto.group || 'general';

    // Additional validation for vendor documents
    this.validateVendorDocument(group, file, uploadDto.metadata);
    const key = this.s3Service.generateKey(group, file.originalname);

    const s3Url = await this.s3Service.uploadFile(file, key);

    const media = this.mediaRepo.create({
      originalName: file.originalname,
      fileName: key,
      s3Url,
      mimeType: file.mimetype,
      fileSize: file.size,
      type: this.getMediaType(file.mimetype),
      group,
      associatedEntityId: uploadDto.associatedEntityId,
      uploadedBy: userId,
      status: MediaStatus.ACTIVE,
      metadata: uploadDto.metadata ? JSON.stringify(uploadDto.metadata) : null,
    });

    return this.mediaRepo.save(media);
  }

  async uploadMultipleFiles(
    files: Express.Multer.File[],
    uploadDto: BulkUploadMediaDto,
    userId: string,
  ): Promise<BulkUploadResponseDto> {
    if (!files || files.length === 0) {
      throw new BadRequestException('At least one file is required');
    }

    if (files.length > 10) {
      throw new BadRequestException('Maximum 10 files allowed per bulk upload');
    }

    const results: BulkUploadFileResult[] = [];
    const errors: string[] = [];
    let successCount = 0;
    let failureCount = 0;

    // Process all files concurrently for better performance
    const uploadPromises = files.map(async (file) => {
      const result: BulkUploadFileResult = {
        originalName: file.originalname,
        success: false,
      };

      try {
        // Get file-specific metadata if provided
        const perFileData = uploadDto.perFileMetadata?.find(
          (meta) => meta.filename === file.originalname,
        );

        // Merge shared metadata with file-specific metadata
        const combinedMetadata = {
          ...uploadDto.metadata,
          ...perFileData?.metadata,
        };

        // Create a temporary upload DTO for this file
        const fileUploadDto: UploadMediaDto = {
          group: uploadDto.group,
          associatedEntityId: uploadDto.associatedEntityId,
          metadata:
            Object.keys(combinedMetadata).length > 0
              ? combinedMetadata
              : undefined,
        };

        // Use existing uploadFile method for consistency
        const media = await this.uploadFile(file, fileUploadDto, userId);

        // Populate success result
        result.id = media.id;
        result.url = media.s3Url;
        result.type = media.type;
        result.group = media.group ?? undefined;
        result.associatedEntityId = media.associatedEntityId ?? undefined;
        result.fileSize = media.fileSize;
        result.mimeType = media.mimeType;
        result.success = true;

        successCount++;
      } catch (error) {
        result.error =
          error instanceof Error ? error.message : 'Unknown upload error';
        result.success = false;
        failureCount++;
      }

      return result;
    });

    // Wait for all uploads to complete
    const uploadResults = await Promise.all(uploadPromises);
    results.push(...uploadResults);

    // Determine overall success (at least one file succeeded)
    const overallSuccess = successCount > 0;

    return {
      success: overallSuccess,
      totalFiles: files.length,
      successCount,
      failureCount,
      results,
      errors,
    };
  }

  private validateFile(file: Express.Multer.File) {
    const allowed = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/pdf',
      'video/mp4',
    ];

    if (!allowed.includes(file.mimetype)) {
      throw new BadRequestException('Unsupported file type');
    }

    const maxSize = 50 * 1024 * 1024; // 50 MB
    if (file.size > maxSize) {
      throw new BadRequestException('File too large');
    }
  }

  async getMediaList(filterDto: MediaFilterDto): Promise<MediaListResponseDto> {
    const {
      page = 1,
      limit = 20,
      group,
      type,
      associatedEntityId,
      uploadedBy,
      status = MediaStatus.ACTIVE,
    } = filterDto;

    const queryBuilder = this.mediaRepo
      .createQueryBuilder('media')
      .where('media.status = :status', { status });

    if (group) {
      queryBuilder.andWhere('media.group = :group', { group });
    }

    if (type) {
      queryBuilder.andWhere('media.type = :type', { type });
    }

    if (associatedEntityId) {
      queryBuilder.andWhere('media.associatedEntityId = :associatedEntityId', {
        associatedEntityId,
      });
    }

    if (uploadedBy) {
      queryBuilder.andWhere('media.uploadedBy = :uploadedBy', { uploadedBy });
    }

    const [data, total] = await queryBuilder
      .orderBy('media.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    const totalPages = Math.ceil(total / limit);

    return {
      data: data.map((media) => this.mapToResponseDto(media)),
      total,
      page,
      limit,
      totalPages,
    };
  }

  async getMediaById(id: string): Promise<MediaResponseDto> {
    const media = await this.mediaRepo.findOne({
      where: { id, status: MediaStatus.ACTIVE },
    });

    if (!media) {
      throw new NotFoundException('Media file not found');
    }

    return this.mapToResponseDto(media);
  }

  async deleteMedia(id: string): Promise<void> {
    const media = await this.mediaRepo.findOne({
      where: { id, status: MediaStatus.ACTIVE },
    });

    if (!media) {
      throw new NotFoundException('Media file not found');
    }

    try {
      // Delete from S3
      await this.s3Service.deleteFile(media.fileName);
    } catch (error) {
      // Log error but continue with database deletion
      console.error('Failed to delete file from S3:', error);
    }

    // Mark as deleted in database
    await this.mediaRepo.update(id, { status: MediaStatus.DELETED });
  }

  async bulkDeleteMedia(ids: string[]): Promise<void> {
    const mediaFiles = await this.mediaRepo.find({
      where: {
        id: In(ids),
        status: MediaStatus.ACTIVE,
      },
    });

    if (mediaFiles.length === 0) {
      throw new NotFoundException('No media files found');
    }

    // Delete from S3 in parallel
    const deletePromises = mediaFiles.map((media) =>
      this.s3Service.deleteFile(media.fileName).catch((error) => {
        console.error(`Failed to delete ${media.fileName} from S3:`, error);
      }),
    );

    await Promise.allSettled(deletePromises);

    // Mark as deleted in database
    await this.mediaRepo.update(
      { id: In(ids) },
      { status: MediaStatus.DELETED },
    );
  }

  async getAvailableGroups(): Promise<string[]> {
    const result = await this.mediaRepo
      .createQueryBuilder('media')
      .select('DISTINCT media.group', 'group')
      .where('media.status = :status', { status: MediaStatus.ACTIVE })
      .andWhere('media.group IS NOT NULL')
      .getRawMany();

    return result
      .map((row: { group?: string }) => row.group)
      .filter((group): group is string => typeof group === 'string')
      .sort();
  }

  async getVendorDocuments(
    vendorId: string,
    step?: string,
    group?: string,
  ): Promise<MediaResponseDto[]> {
    const queryBuilder = this.mediaRepo
      .createQueryBuilder('media')
      .where('media.status = :status', { status: MediaStatus.ACTIVE })
      .andWhere('media.associatedEntityId = :vendorId', { vendorId });

    if (group) {
      queryBuilder.andWhere('media.group = :group', { group });
    } else {
      // Default to vendor document groups
      queryBuilder.andWhere('media.group IN (:...vendorGroups)', {
        vendorGroups: [
          'vendor-business-docs',
          'vendor-brand-docs',
          'vendor-bank-docs',
          'vendor-profile-docs',
        ],
      });
    }

    if (step) {
      queryBuilder.andWhere("JSON_EXTRACT(media.metadata, '$.step') = :step", {
        step,
      });
    }

    const mediaFiles = await queryBuilder
      .orderBy('media.createdAt', 'DESC')
      .getMany();

    return mediaFiles.map((media) => this.mapToResponseDto(media));
  }

  validateVendorDocument(
    group: string,
    file: Express.Multer.File,
    metadata?: Record<string, unknown>,
  ): void {
    const allowedTypes: Record<string, string[]> = {
      'vendor-business-docs': ['application/pdf', 'image/jpeg', 'image/png'],
      'vendor-brand-docs': ['application/pdf', 'image/jpeg', 'image/png'],
      'vendor-bank-docs': ['application/pdf', 'image/jpeg', 'image/png'],
      'vendor-profile-docs': ['image/jpeg', 'image/png', 'image/webp'],
    };

    if (group && group.startsWith('vendor-') && allowedTypes[group]) {
      const allowedForGroup = allowedTypes[group];
      if (
        hasIncludesMethod(allowedForGroup) &&
        !allowedForGroup.includes(file.mimetype)
      ) {
        const joinedTypes = hasJoinMethod(allowedForGroup)
          ? allowedForGroup.join(', ')
          : 'unknown types';
        throw new BadRequestException(
          `Invalid file type for ${group}. Allowed types: ${joinedTypes}`,
        );
      }
    }

    // Validate document type in metadata for vendor documents
    if (
      group &&
      group.startsWith('vendor-') &&
      metadata &&
      typeof metadata.documentType === 'string'
    ) {
      const validDocumentTypes: Record<string, string[]> = {
        'vendor-business-docs': [
          'pan_card',
          'gst_certificate',
          'business_license',
        ],
        'vendor-brand-docs': ['brand_document'],
        'vendor-bank-docs': ['bank_statement', 'cancelled_cheque'],
        'vendor-profile-docs': ['profile_image'],
      };

      const validForGroup = validDocumentTypes[group];
      if (
        validForGroup &&
        hasIncludesMethod(validForGroup) &&
        !validForGroup.includes(metadata.documentType)
      ) {
        throw new BadRequestException(
          `Invalid document type ${metadata.documentType} for group ${group}`,
        );
      }
    }
  }

  private mapToResponseDto(media: MediaFile): MediaResponseDto {
    return {
      id: media.id,
      originalName: media.originalName,
      fileName: media.fileName,
      s3Url: media.s3Url,
      mimeType: media.mimeType,
      fileSize: media.fileSize,
      type: media.type,
      group: media.group,
      associatedEntityId: media.associatedEntityId,
      uploadedBy: media.uploadedBy,
      status: media.status,
      metadata: media.metadata,
      createdAt: media.createdAt,
      updatedAt: media.updatedAt,
    };
  }

  private getMediaType(mimeType: string): MediaType {
    if (mimeType.startsWith('image/')) return MediaType.IMAGE;
    if (mimeType.startsWith('video/')) return MediaType.VIDEO;
    return MediaType.DOCUMENT;
  }
}
