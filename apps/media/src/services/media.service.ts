// apps/media/src/services/media.service.ts
import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { MediaFile } from '../entities/media.entity';
import { S3Service } from './s3.service';
import { MediaType, PlatformType } from '../../../../common/src/enums';
import { UploadMediaDto } from '../dto/upload-media.dto';
import { BulkUploadMediaDto } from '../dto/bulk-upload-media.dto';
import { MediaFilterDto } from '../dto/media-filter.dto';
import {
  MediaListResponseDto,
  MediaResponseDto,
} from '../dto/media-response.dto';
import { ResponseUtil } from '../../../../common/src/utils/response.util';
import { VendorAdminService } from '../../../vendor-service/src/services/vendor-admin.service';

@Injectable()
export class MediaService {
  constructor(
    @InjectRepository(MediaFile)
    private readonly mediaRepo: Repository<MediaFile>,
    private readonly s3Service: S3Service,
    private readonly vendorAdminService: VendorAdminService,
  ) {}

  async uploadFile(
    file: Express.Multer.File,
    uploadDto: UploadMediaDto,
    userId: string,
    platformType?: PlatformType,
  ): Promise<MediaFile> {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    if (!userId) {
      throw new BadRequestException('User ID is required');
    }

    // Only validate file size if size is provided in uploadDto
    this.validateFile(
      file,
      uploadDto.size ? parseInt(uploadDto.size) : undefined,
    );

    // Generate S3 key
    const key = this.generateS3Key(uploadDto.group, file.originalname);
    const s3Url = await this.s3Service.uploadFile(file, key);

    // Create media record with resolved userId (UUID from user table)
    // Type is either provided or auto-detected from MIME type
    // PlatformType is auto-resolved from user context (JWT)
    const media = this.mediaRepo.create({
      originalName: file.originalname,
      fileName: key,
      s3Url,
      mimeType: file.mimetype,
      fileSize: file.size,
      type: uploadDto.type || this.getMediaType(file.mimetype),
      group: uploadDto.group,
      uploadedBy: userId,
      uploaderType: uploadDto.uploader,
      platformType: platformType ?? null,
    });

    return this.mediaRepo.save(media);
  }

  async uploadMultipleFiles(
    files: Express.Multer.File[],
    uploadDto: BulkUploadMediaDto,
    userId: string,
    platformType?: PlatformType,
  ): Promise<{
    succeeded: MediaFile[];
    failed: Array<{ file: string; error: string }>;
  }> {
    if (!files || files.length === 0) {
      throw new BadRequestException('No files provided');
    }

    if (!userId) {
      throw new BadRequestException('User ID is required');
    }

    const maxSize = uploadDto.size ? parseInt(uploadDto.size) : undefined;
    const succeeded: MediaFile[] = [];
    const failed: Array<{ file: string; error: string }> = [];

    // Upload files in parallel with individual error handling
    const uploadPromises = files.map(async (file) => {
      try {
        // Validate individual file
        this.validateFile(file, maxSize);

        // Generate S3 key
        const key = this.generateS3Key(uploadDto.group, file.originalname);
        const s3Url = await this.s3Service.uploadFile(file, key);

        // Create media record - type is auto-detected from MIME type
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
          platformType: platformType ?? null,
        });

        const savedMedia = await this.mediaRepo.save(media);
        succeeded.push(savedMedia);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';
        failed.push({
          file: file.originalname,
          error: errorMessage,
        });
      }
    });

    await Promise.allSettled(uploadPromises);

    return { succeeded, failed };
  }

  private validateFile(file: Express.Multer.File, maxSize?: number) {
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

    // Only validate file size if maxSize is provided
    if (maxSize !== undefined) {
      const maxSizeBytes = maxSize > 0 ? maxSize : 50 * 1024 * 1024; // Default 50 MB if invalid size
      if (file.size > maxSizeBytes) {
        throw new BadRequestException('File too large');
      }
    }
  }

  async getMediaList(filterDto: MediaFilterDto): Promise<MediaListResponseDto> {
    const {
      page = 1,
      pageSize = 10,
      group,
      search,
      fetchAll,
      platformType,
      accountId,
    } = filterDto;

    const queryBuilder = this.mediaRepo.createQueryBuilder('media');

    // Admin-only filters: platformType and accountId
    if (platformType) {
      queryBuilder.andWhere('media.platformType = :platformType', {
        platformType,
      });
    }

    if (accountId) {
      queryBuilder.andWhere('media.uploadedBy = :accountId', {
        accountId,
      });
    }

    if (group) {
      queryBuilder.andWhere('media.group = :group', { group });
    }

    if (search) {
      const searchPattern = '%' + search + '%';
      queryBuilder.andWhere(
        '(media.originalName LIKE :search OR media.fileName LIKE :search)',
        { search: searchPattern },
      );
    }

    // Handle fetchAll option
    const finalQueryBuilder = queryBuilder.orderBy('media.createdAt', 'DESC');

    if (fetchAll === 'true') {
      const data = await finalQueryBuilder.getMany();
      const mappedData = data.map((media) => this.mapToResponseDto(media));
      const meta = ResponseUtil.createPaginationMeta(
        1,
        data.length,
        data.length,
      );
      return { data: mappedData, meta };
    }

    const [data, total] = await finalQueryBuilder
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    const mappedData = data.map((media) => this.mapToResponseDto(media));
    const meta = ResponseUtil.createPaginationMeta(page, pageSize, total);

    return { data: mappedData, meta };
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

  async getAvailableGroups(
    search?: string,
    page: number = 1,
    pageSize: number = 10,
  ): Promise<{ data: string[]; meta: any }> {
    // Create base query for counting distinct groups
    let countQueryBuilder = this.mediaRepo
      .createQueryBuilder('media')
      .select('DISTINCT media.group', 'group')
      .where('media.group IS NOT NULL');

    if (search) {
      countQueryBuilder = countQueryBuilder.andWhere(
        'media.group LIKE :search',
        {
          search: `%${search}%`,
        },
      );
    }

    // Get total count of distinct groups
    const allGroups = await countQueryBuilder.getRawMany();
    const total = allGroups.length;

    // Create query for paginated results
    let queryBuilder = this.mediaRepo
      .createQueryBuilder('media')
      .select('DISTINCT media.group', 'group')
      .where('media.group IS NOT NULL');

    if (search) {
      queryBuilder = queryBuilder.andWhere('media.group LIKE :search', {
        search: `%${search}%`,
      });
    }

    // Apply pagination
    const skip = (page - 1) * pageSize;
    queryBuilder = queryBuilder
      .orderBy('media.group', 'ASC')
      .skip(skip)
      .take(pageSize);

    const result = await queryBuilder.getRawMany();

    const data = result
      .map((row: { group?: string }) => row.group)
      .filter((group): group is string => typeof group === 'string')
      .sort();

    const meta = ResponseUtil.createPaginationMeta(page, pageSize, total);

    return { data, meta };
  }

  // New method: Get available accounts/entities for a specific platform (admin-only)
  async getAvailableAccounts(platformType: PlatformType): Promise<string[]> {
    const result = await this.mediaRepo
      .createQueryBuilder('media')
      .select('DISTINCT media.uploadedBy', 'accountId')
      .where('media.platformType = :platformType', {
        platformType: platformType ?? undefined,
      })
      .getRawMany();

    return result
      .map((row: { accountId?: string }) => row.accountId)
      .filter((accountId): accountId is string => typeof accountId === 'string')
      .sort();
  }

  // Get groups for a specific platform with pagination and search (admin-only)
  async getGroupsByPlatform(
    platformType: PlatformType,
    accountId?: string,
    search?: string,
    page: number = 1,
    pageSize: number = 10,
  ): Promise<{ data: string[]; meta: any }> {
    // Create base query for counting distinct groups
    let countQueryBuilder = this.mediaRepo
      .createQueryBuilder('media')
      .select('DISTINCT media.group', 'group')
      .where('media.group IS NOT NULL')
      .andWhere('media.platformType = :platformType', {
        platformType: platformType ?? undefined,
      });

    if (accountId) {
      countQueryBuilder = countQueryBuilder.andWhere(
        'media.uploadedBy = :accountId',
        {
          accountId,
        },
      );
    }

    if (search) {
      countQueryBuilder = countQueryBuilder.andWhere(
        'media.group LIKE :search',
        {
          search: `%${search}%`,
        },
      );
    }

    // Get total count of distinct groups
    const allGroups = await countQueryBuilder.getRawMany();
    const total = allGroups.length;

    // Create query for paginated results
    let queryBuilder = this.mediaRepo
      .createQueryBuilder('media')
      .select('DISTINCT media.group', 'group')
      .where('media.group IS NOT NULL')
      .andWhere('media.platformType = :platformType', {
        platformType: platformType ?? undefined,
      });

    if (accountId) {
      queryBuilder = queryBuilder.andWhere('media.uploadedBy = :accountId', {
        accountId,
      });
    }

    if (search) {
      queryBuilder = queryBuilder.andWhere('media.group LIKE :search', {
        search: `%${search}%`,
      });
    }

    // Apply pagination
    const skip = (page - 1) * pageSize;
    queryBuilder = queryBuilder
      .orderBy('media.group', 'ASC')
      .skip(skip)
      .take(pageSize);

    const result = await queryBuilder.getRawMany();

    const data = result
      .map((row: { group?: string }) => row.group)
      .filter((group): group is string => typeof group === 'string')
      .sort();

    const meta = ResponseUtil.createPaginationMeta(page, pageSize, total);

    return { data, meta };
  }

  // Get groups for a specific platform (admin-only, legacy - returns array only)
  async getGroupsByPlatformLegacy(
    platformType: PlatformType,
    accountId?: string,
  ): Promise<string[]> {
    let queryBuilder = this.mediaRepo
      .createQueryBuilder('media')
      .select('DISTINCT media.group', 'group')
      .where('media.group IS NOT NULL')
      .andWhere('media.platformType = :platformType', {
        platformType: platformType ?? undefined,
      });

    if (accountId) {
      queryBuilder = queryBuilder.andWhere('media.uploadedBy = :accountId', {
        accountId,
      });
    }

    const result = await queryBuilder.getRawMany();

    return result
      .map((row: { group?: string }) => row.group)
      .filter((group): group is string => typeof group === 'string')
      .sort();
  }

  async getVendorMediaList(
    vendorId: string,
    filterDto: MediaFilterDto,
  ): Promise<MediaListResponseDto> {
    const { page = 1, pageSize = 10, group, search, fetchAll } = filterDto;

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
        '(media.originalName LIKE :search OR media.fileName LIKE :search)',
        { search: searchPattern },
      );
    }

    // Handle fetchAll option
    const finalQueryBuilder = queryBuilder.orderBy('media.createdAt', 'DESC');

    if (fetchAll === 'true') {
      const data = await finalQueryBuilder.getMany();
      const mappedData = data.map((media) => this.mapToResponseDto(media));
      const meta = ResponseUtil.createPaginationMeta(
        1,
        data.length,
        data.length,
      );
      return { data: mappedData, meta };
    }

    const [data, total] = await finalQueryBuilder
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    const mappedData = data.map((media) => this.mapToResponseDto(media));
    const meta = ResponseUtil.createPaginationMeta(page, pageSize, total);

    return { data: mappedData, meta };
  }

  // Get vendor groups with pagination and search
  async getVendorGroups(
    vendorId: string,
    search?: string,
    page: number = 1,
    pageSize: number = 10,
  ): Promise<{ data: string[]; meta: any }> {
    let queryBuilder = this.mediaRepo
      .createQueryBuilder('media')
      .select('DISTINCT media.group', 'group')
      .where('media.group IS NOT NULL')
      .andWhere('media.uploadedBy = :vendorId', { vendorId })
      .andWhere('media.uploaderType = :uploaderType', {
        uploaderType: 'vendor',
      });

    if (search) {
      queryBuilder = queryBuilder.andWhere('media.group LIKE :search', {
        search: `%${search}%`,
      });
    }

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply pagination
    const skip = (page - 1) * pageSize;
    queryBuilder = queryBuilder
      .orderBy('media.group', 'ASC')
      .skip(skip)
      .take(pageSize);

    const result = await queryBuilder.getRawMany();

    const data = result
      .map((row: { group?: string }) => row.group)
      .filter((group): group is string => typeof group === 'string')
      .sort();

    const meta = ResponseUtil.createPaginationMeta(page, pageSize, total);

    return { data, meta };
  }

  // Get vendor groups (legacy - returns array only)
  async getVendorGroupsLegacy(vendorId: string): Promise<string[]> {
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
      platformType: media.platformType,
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

  // Get distinct accounts/entities for a specific platform with display info
  // Calls vendor service to get vendor names (respects service boundaries)
  // Supports pagination and search by name/email
  async getAccountsWithNames(
    platformType: PlatformType,
    page: number = 1,
    pageSize: number = 10,
    search?: string,
  ): Promise<{
    data: Array<{
      id: string;
      name: string;
      uploaderType: string;
      platformType: string;
    }>;
    meta: any;
  }> {
    // Only handle vendor platform type for now
    if (platformType !== PlatformType.VENDOR) {
      return {
        data: [],
        meta: ResponseUtil.createPaginationMeta(1, pageSize, 0),
      };
    }

    // Get distinct vendor IDs who have uploaded media
    const distinctVendorIds = await this.mediaRepo
      .createQueryBuilder('media')
      .select('DISTINCT media.uploadedBy', 'id')
      .where('media.platformType = :platformType', { platformType })
      .andWhere('media.uploaderType = :uploaderType', {
        uploaderType: 'vendor',
      })
      .getRawMany();

    const vendorIds = distinctVendorIds
      .map((row) => row.id)
      .filter(Boolean) as string[];

    if (vendorIds.length === 0) {
      return {
        data: [],
        meta: ResponseUtil.createPaginationMeta(1, pageSize, 0),
      };
    }

    // Get paginated vendor list from vendor service with search
    // Note: This gets ALL matching vendors, then filters by media uploads
    // This is a temporary approach; ideally vendor service would accept vendorIds filter
    const { data: allVendors } =
      await this.vendorAdminService.getVendorsListSimple(
        1,
        1000, // Large page size to get all vendors
        search,
      );

    // Filter to only vendors who have uploaded media
    const vendors = allVendors.filter((v) => vendorIds.includes(v.id));

    // Apply pagination on filtered results
    const total = vendors.length;
    const start = (page - 1) * pageSize;
    const paginatedVendors = vendors.slice(start, start + pageSize);

    // Map to response format
    const data = paginatedVendors.map((v) => ({
      id: v.id,
      name: v.fullName,
      uploaderType: 'vendor',
      platformType: platformType as string,
    }));

    const meta = ResponseUtil.createPaginationMeta(page, pageSize, total);

    return { data, meta };
  }
}
