// apps/media/src/controllers/media.controller.ts
import {
  Controller,
  Post,
  Get,
  Delete,
  Patch,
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
} from '../dto/media-response.dto';
import { BulkUploadResponseDto } from '../dto/bulk-upload-response.dto';
import { UpdateMediaDto } from '../dto/update-media.dto';
// Import JwtAuthGuard to support both admin and vendor tokens
import { FlexibleAuthGuard } from '../../../../common/src/guards/flexible-auth.guard';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import * as multer from 'multer';
const memoryStorage = multer.memoryStorage();

@ApiTags('Media')
@ApiBearerAuth()
@Controller('media')
@UseGuards(FlexibleAuthGuard) // Supports both admin and vendor JWT tokens
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload')
  @ApiOperation({
    summary: 'Upload media file with organized storage',
    description:
      'Upload files to organized S3 structure. Only requires file + group. Entity binding handled during form submission.',
  })
  @ApiResponse({ type: MediaUploadResponseDto })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Simple file upload with group validation',
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'The file to upload (required)',
        },
        group: {
          type: 'string',
          enum: ['vendor-documents'],
          description:
            'Media group (required, validated against user permissions)',
          example: 'vendor-documents',
        },
        metadata: {
          type: 'object',
          description: 'Optional: Document metadata',
          example: { documentType: 'pan_card', step: 'personal_details' },
        },
      },
      required: ['file', 'group'],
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
  ): Promise<MediaUploadResponseDto> {
    const media = await this.mediaService.uploadFile(file, body, req);

    return {
      id: media.id,
      url: media.s3Url,
      type: media.type,
      group: media.group,
      associatedEntityId: media.associatedEntityId,
      fileSize: media.fileSize,
      mimeType: media.mimeType,
    };
  }

  @Post('bulk-upload')
  @ApiOperation({ summary: 'Upload multiple media files to S3' })
  @ApiResponse({ type: BulkUploadResponseDto })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Multiple file upload (max 10)',
    schema: {
      type: 'object',
      properties: {
        files: { type: 'array', items: { type: 'string', format: 'binary' } },
        group: { type: 'string' },
        associatedEntityId: { type: 'string' },
        metadata: { type: 'object' },
        perFileMetadata: { type: 'array', items: { type: 'object' } },
      },
    },
  })
  @UseInterceptors(
    FilesInterceptor('files', 10, { storage: memoryStorage }),
    TransformInterceptor,
  ) // Max 10 files
  async bulkUpload(
    @UploadedFiles() files: Express.Multer.File[],
    @Body() body: BulkUploadMediaDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<BulkUploadResponseDto> {
    return this.mediaService.uploadMultipleFiles(files, body, req);
  }

  @Get('list')
  @ApiOperation({ summary: 'Get media files with filtering and pagination' })
  @ApiResponse({ type: MediaListResponseDto })
  @UseInterceptors(TransformInterceptor)
  async getMediaList(
    @Query() filterDto: MediaFilterDto,
  ): Promise<MediaListResponseDto> {
    return this.mediaService.getMediaList(filterDto);
  }

  @Get('groups')
  @ApiOperation({ summary: 'Get available media groups/folders' })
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

  @Get('vendor-documents/:vendorId')
  @ApiOperation({ summary: 'Get vendor-specific documents by step' })
  @ApiResponse({
    schema: {
      type: 'object',
      properties: {
        documents: {
          type: 'array',
          items: { $ref: '#/components/schemas/MediaResponseDto' },
        },
      },
    },
  })
  @UseInterceptors(TransformInterceptor)
  async getVendorDocuments(
    @Param('vendorId', ParseUUIDPipe) vendorId: string,
    @Query('step') step?: string,
    @Query('group') group?: string,
  ): Promise<{ documents: MediaResponseDto[] }> {
    const documents = await this.mediaService.getVendorDocuments(
      vendorId,
      step,
      group,
    );
    return { documents };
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
    return { message: 'Media file deleted successfully' };
  }

  @Post('bulk-delete')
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
  async bulkDeleteMedia(
    @Body() body: { ids: string[] },
  ): Promise<{ message: string; deletedCount: number }> {
    await this.mediaService.bulkDeleteMedia(body.ids);
    return {
      message: 'Media files deleted successfully',
      deletedCount: body.ids.length,
    };
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update media file entity association and metadata',
    description:
      'Allows binding media files to entities after upload, useful for temp uploads or updating associations',
  })
  @ApiResponse({ type: MediaResponseDto })
  @UseInterceptors(TransformInterceptor)
  async updateMedia(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateDto: UpdateMediaDto,
  ): Promise<MediaResponseDto> {
    return this.mediaService.updateMedia(id, updateDto);
  }

  @Post('bind-multiple')
  @ApiOperation({
    summary: 'Bind multiple media files to an entity',
    description:
      'Batch operation to associate multiple temp uploads with a specific entity',
  })
  @ApiResponse({
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        updatedCount: { type: 'number' },
        updatedIds: { type: 'array', items: { type: 'string' } },
      },
    },
  })
  @UseInterceptors(TransformInterceptor)
  async bindMultipleMedia(
    @Body()
    body: {
      mediaIds: string[];
      associatedEntityId: string;
      group?: string;
    },
  ): Promise<{ message: string; updatedCount: number; updatedIds: string[] }> {
    const result = await this.mediaService.bindMultipleMedia(
      body.mediaIds,
      body.associatedEntityId,
      body.group,
    );
    return {
      message: 'Media files bound successfully',
      updatedCount: result.length,
      updatedIds: result,
    };
  }
}
