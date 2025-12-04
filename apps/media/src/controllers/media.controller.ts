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
} from '../dto/media-response.dto';
import { BulkUploadResponseDto } from '../dto/bulk-upload-response.dto';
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
  @ApiOperation({ summary: 'Upload a media file to S3' })
  @ApiResponse({ type: MediaUploadResponseDto })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Single file upload',
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        group: { type: 'string' },
        associatedEntityId: { type: 'string' },
        metadata: { type: 'object' },
      },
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
    const userId = req.user?.sub || req.user?.id || '';
    const media = await this.mediaService.uploadFile(file, body, userId);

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
    const userId = req.user?.sub || req.user?.id || '';
    return this.mediaService.uploadMultipleFiles(files, body, userId);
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

}
