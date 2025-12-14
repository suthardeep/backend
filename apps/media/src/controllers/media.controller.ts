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
} from '@nestjs/swagger';
import { MediaService } from '../services/media.service';
import { UploadMediaDto } from '../dto/upload-media.dto';
import { BulkUploadMediaDto } from '../dto/bulk-upload-media.dto';
import { MediaFilterDto } from '../dto/media-filter.dto';
import {
  MediaListResponseDto,
  MediaResponseDto,
  MediaUploadResponseDto,
  BulkUploadResponseDto,
} from '../dto/media-response.dto';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import { UserContextService } from '../../../../common/src/services/user-context.service';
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
  ) {}

  @Post('upload')
  @ApiOperation({
    summary: 'Upload media file',
    description:
      'Upload a single file to S3 organized by group/folder. Media type is  . Returns media metadata. User ID is auto-resolved from bearer token.',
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
          description: 'Media type (optional,  )',
          example: 'image',
        },
        uploader: {
          type: 'string',
          enum: ['customer', 'vendor', 'admin', 'warehouse'],
          description: 'Uploader type (required)',
          example: 'customer',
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
      required: ['file', 'uploader', 'group'],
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
    // Resolve user context from bearer token (mandatory for proper UUID mapping from user table)
    const userContext = await this.userContextService.resolveUserContext(req);

    const media = await this.mediaService.uploadFile(
      file,
      body,
      userContext.entityId,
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
      required: ['files', 'uploader', 'group'],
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

    const result = await this.mediaService.uploadMultipleFiles(
      files,
      body,
      userContext.entityId,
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
  @ApiOperation({ summary: 'Get media files with filtering and pagination' })
  @ApiResponse({ type: MediaListResponseDto })
  @UseInterceptors(TransformInterceptor)
  async getMediaList(@Query() filterDto: MediaFilterDto) {
    const { data, meta } = await this.mediaService.getMediaList(filterDto);
    return ResponseUtil.paginated(data, meta);
  }

  @Get('groups')
  @ApiOperation({ summary: 'Get all available media groups/folders' })
  @ApiResponse({
    schema: {
      type: 'object',
      properties: {
        groups: {
          type: 'array',
          items: { type: 'string' },
        },
      },
    },
  })
  @UseInterceptors(TransformInterceptor)
  async getGroups(): Promise<{ groups: string[] }> {
    const groups = await this.mediaService.getAvailableGroups();
    return { groups };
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

  @Get('vendor/list')
  @ApiOperation({
    summary: 'Get vendor-specific media files',
    description:
      'Get all media files uploaded by the authenticated vendor. Uploader type is automatically set to vendor.',
  })
  @ApiResponse({ type: MediaListResponseDto })
  @UseInterceptors(TransformInterceptor)
  async getVendorMediaList(
    @Request() req: AuthenticatedRequest,
    @Query() filterDto: MediaFilterDto,
  ) {
    const userContext = await this.userContextService.resolveUserContext(req);
    if (userContext.entityType !== 'vendor') {
      throw new ForbiddenException('Only vendors can access this resource');
    }
    const vendorId = userContext.entityId;
    const { data, meta } = await this.mediaService.getVendorMediaList(
      vendorId,
      filterDto,
    );
    return ResponseUtil.paginated(data, meta);
  }

  @Get('vendor/groups')
  @ApiOperation({
    summary: 'Get vendor-specific media groups/folders',
    description:
      'Get all folder/group names used by a specific vendor for media organization.',
  })
  @ApiResponse({
    schema: {
      type: 'object',
      properties: {
        groups: {
          type: 'array',
          items: { type: 'string' },
          example: ['vendor-documents', 'licenses'],
        },
      },
    },
  })
  @UseInterceptors(TransformInterceptor)
  async getVendorGroups(
    @Request() req: AuthenticatedRequest,
  ): Promise<{ groups: string[] }> {
    // console.log('Fetching vendor media groups',req.user);
    const userContext = await this.userContextService.resolveUserContext(req);
    if (userContext.entityType !== 'vendor') {
      throw new ForbiddenException('Only vendors can access this resource');
    }
    const vendorId = userContext.entityId;
    const groups = await this.mediaService.getVendorGroups(vendorId);
    return { groups };
  }
}
