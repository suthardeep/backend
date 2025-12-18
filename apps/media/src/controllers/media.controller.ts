// apps/media/src/controllers/media.controller.ts
import {
  Controller,
  Post,
  Get,
  Delete,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  Body,
  Request,
  UseGuards,
  Param,
  Query,
  ParseUUIDPipe,
  BadRequestException,
} from '@nestjs/common';
import { AuthenticatedRequest } from '../../../../common/src/interfaces/auth-request.interface';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
  ApiQuery,
  ApiExcludeEndpoint,
} from '@nestjs/swagger';
import { MediaService } from '../services/media.service';
import { UploadMediaDto } from '../dto/upload-media.dto';
import { BulkUploadMediaDto } from '../dto/bulk-upload-media.dto';
import { MediaFilterDto } from '../dto/media-filter.dto';
import { MyMediaFilterDto } from '../dto/my-media-filter.dto';
import { GroupSearchDto } from '../dto/group-search.dto';
import { PaginatedGroupsResponseDto } from '../dto/paginated-groups-response.dto';
import { AccountListResponseDto } from '../dto/account-list.dto';
import { AccountSearchDto } from '../dto/account-search.dto';
import {
  MediaListResponseDto,
  MediaResponseDto,
  MediaUploadResponseDto,
  BulkUploadResponseDto,
} from '../dto/media-response.dto';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { AdminGuard } from '../../../../common/src/guards/admin.guard';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import { UserContextService } from '../../../../common/src/services/user-context.service';
import { PlatformType } from '../../../../common/src/enums';
import { ForbiddenException } from '@nestjs/common';
import * as multer from 'multer';
import { ResponseUtil } from '../../../../common/src/utils/response.util';

const memoryStorage = multer.memoryStorage();

@ApiTags('Media')
@ApiBearerAuth('bearerAuth')
@Controller('media')
@UseGuards(JwtAuthGuard)
export class MediaController {
  constructor(
    private readonly mediaService: MediaService,
    private readonly userContextService: UserContextService,
  ) { }

  @Post('upload')
  @ApiOperation({
    summary: 'Upload media file',
    description:
      'Upload a single file to S3 organized by group/folder. Returns media metadata. User ID is auto-resolved from bearer token.',
  })
  @ApiResponse({ type: MediaUploadResponseDto })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'File upload with media metadata',
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'The file to upload (required)',
        },
        type: {
          type: 'string',
          enum: ['image', 'document', 'video'],
          description:
            'Media type (optional, auto-detected from MIME type if not provided)',
          example: 'image',
        },
        uploader: {
          type: 'string',
          enum: ['customer', 'vendor', 'admin', 'warehouse'],
          description: 'Uploader type (required)',
          example: 'vendor',
        },
        platformType: {
          type: 'string',
          enum: ['vendor', 'admin', 'warehouse', 'customer'],
          description: 'Platform type (required)',
          example: 'vendor',
        },
        group: {
          type: 'string',
          description: 'Folder/group name for organization (required)',
          example: 'vendor-documents',
        },
        size: {
          type: 'string',
          description: 'Maximum file size in bytes (optional)',
          example: '5242880',
        },
      },
      required: ['file', 'uploader', 'platformType', 'group'],
    },
  })
  @UseInterceptors(
    FileInterceptor('file', { storage: memoryStorage }),
    TransformInterceptor,
  )
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: UploadMediaDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<any> {
    // Resolve user context from bearer token
    const userContext = await this.userContextService.resolveUserContext(req);

    // Use platformType from request body
    const media = await this.mediaService.uploadFile(
      file,
      body,
      userContext.entityId,
      body.platformType,
    );

    // Return all media columns
    return media;
  }

  @Post('bulk-upload')
  @ApiOperation({
    summary: 'Upload multiple media files',
    description:
      'Upload multiple files to S3 at once. All files are organized in the same group/folder. Media type is auto-detected from file MIME type. Returns array of upload results with success/failure details. User ID is auto-resolved from bearer token.',
  })
  @ApiResponse({ type: BulkUploadResponseDto })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Multiple file upload with shared metadata',
    schema: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: {
            type: 'string',
            format: 'binary',
          },
          description: 'The files to upload (required, maximum 10 files)',
        },
        uploader: {
          type: 'string',
          enum: ['customer', 'vendor', 'admin', 'warehouse'],
          description: 'Uploader type (required)',
          example: 'vendor',
        },
        platformType: {
          type: 'string',
          enum: ['vendor', 'admin', 'warehouse', 'customer'],
          description: 'Platform type (required)',
          example: 'vendor',
        },
        group: {
          type: 'string',
          description: 'Folder/group name for organization (required)',
          example: 'vendor-documents',
        },
        size: {
          type: 'string',
          description: 'Maximum file size in bytes for all files (optional)',
          example: '5242880',
        },
      },
      required: ['files', 'uploader', 'platformType', 'group'],
    },
  })
  @UseInterceptors(
    FilesInterceptor('files', 10, { storage: memoryStorage }),
    TransformInterceptor,
  )
  async bulkUpload(
    @UploadedFiles() files: Express.Multer.File[],
    @Body() body: BulkUploadMediaDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<BulkUploadResponseDto> {
    // Resolve user context from bearer token
    const userContext = await this.userContextService.resolveUserContext(req);

    // Use platformType from request body
    const result = await this.mediaService.uploadMultipleFiles(
      files,
      body,
      userContext.entityId,
      body.platformType,
    );

    // Format response
    return {
      succeeded: result.succeeded.map((media) => ({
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
      })),
      failed: result.failed,
      total: files.length,
      successCount: result.succeeded.length,
      failureCount: result.failed.length,
    };
  }

  @Get('list')
  @UseGuards(AdminGuard)
  @ApiOperation({
    summary: 'Get media files with filtering and pagination (Admin Only)',
    description:
      'Admin-only endpoint. Filter by platform and specific account/entity for data segregation.',
  })
  @ApiQuery({
    name: 'platformType',
    required: false,
    enum: PlatformType,
    description: 'Platform type (vendor, admin, warehouse, customer)',
  })
  @ApiQuery({
    name: 'accountId',
    required: false,
    description: 'Filter by specific vendor/customer/warehouse ID',
  })
  @ApiQuery({
    name: 'group',
    required: false,
    description: 'Filter by group/folder name',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search by file name',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (1-indexed)',
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    description: 'Items per page',
  })
  @ApiResponse({ type: MediaListResponseDto })
  @UseInterceptors(TransformInterceptor)
  async getMediaList(@Query() filterDto: MediaFilterDto) {
    const { data, meta } = await this.mediaService.getMediaList(filterDto);
    return ResponseUtil.paginated(data, meta);
  }

  @Get('groups')
  @UseGuards(AdminGuard)
  @ApiOperation({
    summary: 'Get available media groups/folders (Admin Only)',
    description:
      'Admin-only endpoint. Optionally filter by platform type and/or accountId for platform-specific groups. Supports pagination and search.',
  })
  @ApiQuery({
    name: 'platformType',
    required: false,
    enum: PlatformType,
    description: 'Platform type (vendor, admin, warehouse, customer)',
  })
  @ApiQuery({
    name: 'accountId',
    required: false,
    description: 'Filter groups by specific vendor/customer/warehouse ID',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search by group name',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number (1-indexed)',
    example: 1,
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    description: 'Number of items per page',
    example: 10,
  })
  @ApiResponse({
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'array',
          items: { type: 'string' },
        },
        meta: {
          type: 'object',
          properties: {
            page: { type: 'number' },
            pageSize: { type: 'number' },
            total: { type: 'number' },
            totalPages: { type: 'number' },
            hasMore: { type: 'boolean' },
          },
        },
      },
    },
  })
  @UseInterceptors(TransformInterceptor)
  async getGroups(
    @Query('platformType') platformType?: PlatformType,
    @Query('accountId') accountId?: string,
    @Query() groupSearchDto?: GroupSearchDto,
  ): Promise<PaginatedGroupsResponseDto> {
    const page = groupSearchDto?.page || 1;
    const pageSize = groupSearchDto?.pageSize || 10;
    const search = groupSearchDto?.search;

    if (platformType) {
      // Admin-only: filter by platformType (optionally by accountId within that platform)
      return await this.mediaService.getGroupsByPlatform(
        platformType,
        accountId,
        search,
        page,
        pageSize,
      );
    } else {
      // Get all groups with pagination and search
      return await this.mediaService.getAvailableGroups(search, page, pageSize);
    }
  }

  @Get('accounts')
  @ApiExcludeEndpoint()
  @UseGuards(AdminGuard)
  @ApiOperation({
    summary: 'Get list of accounts/entities by platform (Admin Only)',
    description:
      'Admin-only endpoint. Returns paginated list of vendors/customers/warehouses with pagination and search support.',
  })
  @ApiQuery({
    name: 'platformType',
    required: true,
    enum: PlatformType,
    description: 'Platform type (vendor, admin, warehouse, customer)',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (1-indexed)',
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    description: 'Items per page',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Search by vendor name or email',
  })
  @ApiResponse({ type: AccountListResponseDto })
  @UseInterceptors(TransformInterceptor)
  async getAccounts(
    @Query('platformType') platformType: PlatformType,
    @Query() searchDto: AccountSearchDto,
  ): Promise<any> {
    if (!platformType) {
      throw new BadRequestException('platformType is required');
    }
    const { page = 1, pageSize = 10, search } = searchDto;
    const result = await this.mediaService.getAccountsWithNames(
      platformType,
      page,
      pageSize,
      search,
    );
    return result;
  }

  // Specific routes MUST come before parameterized routes (:id)
  @Get('my-files')
  @ApiOperation({
    summary: 'Get my uploaded media files',
    description:
      'Get all media files uploaded by the authenticated user (vendor, customer, admin, warehouse). User ID is automatically resolved from JWT token.',
  })
  @ApiQuery({
    name: 'group',
    required: false,
    description: 'Filter by group/folder name',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search by file name',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (1-indexed)',
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    description: 'Items per page',
  })
  @ApiResponse({ type: MediaListResponseDto })
  @UseInterceptors(TransformInterceptor)
  async getMyMediaList(
    @Request() req: AuthenticatedRequest,
    @Query() filterDto: MyMediaFilterDto,
  ) {
    // Resolve user context from JWT
    const userContext = await this.userContextService.resolveUserContext(req);
    const userId = userContext.entityId;

    // Get media files for this user
    const { data, meta } = await this.mediaService.getMediaByUserId(
      userId,
      filterDto,
    );
    return ResponseUtil.paginated(data, meta);
  }

  @Get('my-groups')
  @ApiOperation({
    summary: 'Get my media groups/folders',
    description:
      'Get all folder/group names used by the authenticated user for media organization. User ID is automatically resolved from JWT token. Supports pagination and search.',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search by group name',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number (1-indexed)',
    example: 1,
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    description: 'Number of items per page',
    example: 10,
  })
  @ApiResponse({
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'array',
          items: { type: 'string' },
          example: ['documents', 'licenses', 'product-images'],
        },
        meta: {
          type: 'object',
          properties: {
            page: { type: 'number' },
            pageSize: { type: 'number' },
            total: { type: 'number' },
            totalPages: { type: 'number' },
            hasMore: { type: 'boolean' },
          },
        },
      },
    },
  })
  @UseInterceptors(TransformInterceptor)
  async getMyGroups(
    @Request() req: AuthenticatedRequest,
    @Query() groupSearchDto?: GroupSearchDto,
  ): Promise<PaginatedGroupsResponseDto> {
    // Resolve user context from JWT
    const userContext = await this.userContextService.resolveUserContext(req);
    const userId = userContext.entityId;

    const page = groupSearchDto?.page || 1;
    const pageSize = groupSearchDto?.pageSize || 10;
    const search = groupSearchDto?.search;

    return await this.mediaService.getGroupsByUserId(
      userId,
      search,
      page,
      pageSize,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get media file details by ID' })
  @ApiResponse({ type: MediaResponseDto })
  @UseInterceptors(TransformInterceptor)
  async getMediaById(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MediaResponseDto> {
    return this.mediaService.getMediaById(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a media file' })
  @ApiResponse({
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
      },
    },
  })
  @UseInterceptors(TransformInterceptor)
  async deleteMedia(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ message: string }> {
    await this.mediaService.deleteMedia(id);
    return { message: 'Media deleted successfully' };
  }

  @Post('delete')
  @ApiOperation({ summary: 'Delete multiple media files' })
  @ApiResponse({
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        deletedCount: { type: 'number' },
      },
    },
  })
  @UseInterceptors(TransformInterceptor)
  async bulkDelete(
    @Body() body: { mediaIds: string[] },
  ): Promise<{ message: string; deletedCount: number }> {
    await this.mediaService.deleteMultipleMedia(body.mediaIds);
    return {
      message: 'Media files deleted successfully',
      deletedCount: body.mediaIds.length,
    };
  }

  @Post('change-folder')
  @ApiOperation({
    summary: 'Move media files to different folder/group',
    description:
      'Move one or multiple media files to a different folder/group. Useful for organizing media files after upload.',
  })
  @ApiBody({
    description: 'Media IDs and target folder name',
    schema: {
      type: 'object',
      properties: {
        mediaIds: {
          type: 'array',
          items: { type: 'string', format: 'uuid' },
          description: 'Array of media file IDs to move',
          example: [
            '0ec2d121-5752-4b35-9c69-b33f0939d814',
            '1ec2d121-5752-4b35-9c69-b33f0939d815',
          ],
        },
        folderName: {
          type: 'string',
          description: 'Target folder/group name',
          example: 'vendor-documents',
        },
      },
      required: ['mediaIds', 'folderName'],
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Media folder changed successfully',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 200 },
        message: {
          type: 'string',
          example: 'Media folder changed successfully',
        },
        data: {
          type: 'object',
          properties: {
            message: {
              type: 'string',
              example: 'Media folder changed successfully',
            },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'No media files found with the provided IDs',
  })
  @UseInterceptors(TransformInterceptor)
  async changeFolder(
    @Body()
    body: {
      mediaIds: string[];
      folderName: string;
    },
  ): Promise<{ message: string }> {
    await this.mediaService.changeFolder(body.mediaIds, body.folderName);
    return { message: 'Media folder changed successfully' };
  }

}
