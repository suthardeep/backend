// apps/media/src/services/media.service.ts
import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { MediaFile, MediaType } from '../entities/media.entity';
import { S3Service } from './s3.service';
import { UploadMediaDto } from '../dto/upload-media.dto';
import { MediaFilterDto } from '../dto/media-filter.dto';
import {
  MediaListResponseDto,
  MediaResponseDto,
} from '../dto/media-response.dto';
import { AuthenticatedRequest } from '../../../../common/src/interfaces/auth-request.interface';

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
    req: AuthenticatedRequest,
  ): Promise<MediaFile> {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    this.validateFile(file);

    // Get userId from request or DTO
    const userId = uploadDto.userId || req.user?.id;
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }

    // Generate S3 key
    const key = this.generateS3Key(uploadDto.group, file.originalname);
    const s3Url = await this.s3Service.uploadFile(file, key);

    // Create media record
    const media = this.mediaRepo.create({
      originalName: file.originalname,
      fileName: key,
      s3Url,
      mimeType: file.mimetype,
      fileSize: file.size,
      type: this.getMediaType(file.mimetype),
      group: uploadDto.group,
      uploadedBy: userId,
      uploaderType: uploadDto.uploader,
    });

    return this.mediaRepo.save(media);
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
      search,
      uploader,
      fetchAll,
    } = filterDto;

    const queryBuilder = this.mediaRepo.createQueryBuilder('media');

    if (group) {
      queryBuilder.andWhere('media.group = :group', { group });
    }

    if (search) {
      const searchPattern = '%' + search + '%';
      queryBuilder.andWhere(
        '(media.originalName ILIKE :search OR media.fileName ILIKE :search)',
        { search: searchPattern },
      );
    }

    if (uploader) {
      queryBuilder.andWhere('media.uploaderType = :uploader', { uploader });
    }

    // Handle fetchAll option
    const finalQueryBuilder = queryBuilder.orderBy('media.createdAt', 'DESC');

    if (fetchAll === 'true') {
      const data = await finalQueryBuilder.getMany();
      return {
        data: data.map((media) => this.mapToResponseDto(media)),
        total: data.length,
        page: 1,
        limit: data.length,
        totalPages: 1,
      };
    }

    const [data, total] = await finalQueryBuilder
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
      where: { id },
    });

    if (!media) {
      throw new NotFoundException('Media file not found');
    }

    return this.mapToResponseDto(media);
  }

  async deleteMedia(id: string): Promise<void> {
    const media = await this.mediaRepo.findOne({
      where: { id },
    });

    if (!media) {
      throw new NotFoundException('Media file not found');
    }

    try {
      // Delete from S3
      await this.s3Service.deleteFile(media.fileName);
    } catch (error) {
      console.error('Failed to delete file from S3:', error);
    }

    // Delete from database
    await this.mediaRepo.remove(media);
  }

  async deleteMultipleMedia(ids: string[]): Promise<void> {
    const mediaFiles = await this.mediaRepo.find({
      where: {
        id: In(ids),
      },
    });

    if (mediaFiles.length === 0) {
      throw new NotFoundException('No media files found');
    }

    // Delete from S3 in parallel
    const deletePromises = mediaFiles.map((media) =>
      this.s3Service.deleteFile(media.fileName).catch((error) => {
        console.error(
          'Failed to delete ' + media.fileName + ' from S3:',
          error,
        );
      }),
    );

    await Promise.allSettled(deletePromises);

    // Delete from database
    await this.mediaRepo.remove(mediaFiles);
  }

  async changeFolder(mediaIds: string[], folderName: string): Promise<void> {
    const result = await this.mediaRepo.update(
      { id: In(mediaIds) },
      { group: folderName },
    );

    if (result.affected === 0) {
      throw new NotFoundException('No media files found with the provided IDs');
    }
  }

  async getAvailableGroups(): Promise<string[]> {
    const result = await this.mediaRepo
      .createQueryBuilder('media')
      .select('DISTINCT media.group', 'group')
      .where('media.group IS NOT NULL')
      .getRawMany();

    return result
      .map((row: { group?: string }) => row.group)
      .filter((group): group is string => typeof group === 'string')
      .sort();
  }

  async getVendorMediaList(
    vendorId: string,
    filterDto: MediaFilterDto,
  ): Promise<MediaListResponseDto> {
    const { page = 1, limit = 20, group, search, fetchAll } = filterDto;

    const queryBuilder = this.mediaRepo.createQueryBuilder('media');

    // Filter by vendor (uploadedBy = vendorId and uploaderType = 'vendor')
    queryBuilder.andWhere('media.uploadedBy = :vendorId', { vendorId });
    queryBuilder.andWhere('media.uploaderType = :uploaderType', {
      uploaderType: 'vendor',
    });

    if (group) {
      queryBuilder.andWhere('media.group = :group', { group });
    }

    if (search) {
      const searchPattern = '%' + search + '%';
      queryBuilder.andWhere(
        '(media.originalName ILIKE :search OR media.fileName ILIKE :search)',
        { search: searchPattern },
      );
    }

    // Handle fetchAll option
    const finalQueryBuilder = queryBuilder.orderBy('media.createdAt', 'DESC');

    if (fetchAll === 'true') {
      const data = await finalQueryBuilder.getMany();
      return {
        data: data.map((media) => this.mapToResponseDto(media)),
        total: data.length,
        page: 1,
        limit: data.length,
        totalPages: 1,
      };
    }

    const [data, total] = await finalQueryBuilder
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

  async getVendorGroups(vendorId: string): Promise<string[]> {
    const result = await this.mediaRepo
      .createQueryBuilder('media')
      .select('DISTINCT media.group', 'group')
      .where('media.group IS NOT NULL')
      .andWhere('media.uploadedBy = :vendorId', { vendorId })
      .andWhere('media.uploaderType = :uploaderType', {
        uploaderType: 'vendor',
      })
      .getRawMany();

    const groups = result
      .map((row: { group?: string }) => row.group)
      .filter((group): group is string => typeof group === 'string')
      .sort();


    if (groups.length === 0) {
      return ['vendor-documents'];
    }

    return groups;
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
      uploadedBy: media.uploadedBy,
      uploaderType: media.uploaderType,
      createdAt: media.createdAt,
      updatedAt: media.updatedAt,
    };
  }

  private generateS3Key(group: string, fileName: string): string {
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 8);
    const extension = fileName.split('.').pop();
    return group + '/' + timestamp + '-' + randomString + '.' + extension;
  }

  private getMediaType(mimeType: string): MediaType {
    if (mimeType.startsWith('image/')) return MediaType.IMAGE;
    if (mimeType.startsWith('video/')) return MediaType.VIDEO;
    return MediaType.DOCUMENT;
  }
}
