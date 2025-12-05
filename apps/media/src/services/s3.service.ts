// apps/media/src/services/s3.service.ts
import { Injectable, Logger } from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { ConfigService } from '@nestjs/config';
import {
  getErrorMessage,
  getErrorStack,
} from '../../../../common/src/utils/error.utils';
import {
  MediaGroup,
  MediaGroupHelper,
} from '../../../../common/src/enums/media-group.enum';

@Injectable()
export class S3Service {
  private readonly logger = new Logger(S3Service.name);
  private readonly s3Client: S3Client;
  private readonly bucketName: string;
  private readonly region: string;

  constructor(private readonly configService: ConfigService) {
    // Get AWS configuration with defaults and validation
    this.region = this.configService.get<string>('AWS_REGION') || 'us-east-1';
    this.bucketName = this.configService.get<string>('AWS_S3_BUCKET') || '';

    const accessKeyId =
      this.configService.get<string>('AWS_ACCESS_KEY_ID') || '';
    const secretAccessKey =
      this.configService.get<string>('AWS_SECRET_ACCESS_KEY') || '';

    // Validate required AWS credentials
    if (!this.bucketName) {
      this.logger.error('AWS_S3_BUCKET environment variable is required');
      throw new Error('AWS_S3_BUCKET environment variable is required');
    }

    if (!accessKeyId || !secretAccessKey) {
      this.logger.error(
        'AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY environment variables are required',
      );
      throw new Error('AWS credentials are required');
    }

    this.s3Client = new S3Client({
      region: this.region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });

    this.logger.log(
      `S3Service initialized for region: ${this.region}, bucket: ${this.bucketName}`,
    );
  }

  async uploadFile(
    file: Express.Multer.File,
    key: string,
    metadata?: Record<string, string>,
  ): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: key,
      Body: file.buffer, // memory buffer from Multer
      ContentType: file.mimetype,
      Metadata: metadata,
    });

    try {
      await this.s3Client.send(command);

      const s3Url = `https://${this.bucketName}.s3.${this.region}.amazonaws.com/${key}`;
      this.logger.log(`File uploaded to S3: ${s3Url}`);
      return s3Url;
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      const stack = getErrorStack(error);
      this.logger.error(`S3 upload failed: ${message}`, stack);
      throw error;
    }
  }

  async deleteFile(key: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: this.bucketName,
      Key: key,
    });

    try {
      await this.s3Client.send(command);
      this.logger.log(`File deleted from S3: ${key}`);
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      const stack = getErrorStack(error);
      this.logger.error(`S3 delete failed: ${message}`, stack);
      throw error;
    }
  }

  generateKey(group: string, originalName: string): string {
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 10);
    const sanitized = originalName.replace(/[^a-zA-Z0-9.-]/g, '_');

    return `${group}/${timestamp}_${randomId}_${sanitized}`;
  }

  /**
   * Generate structured S3 key based on MediaGroup and user context
   */
  generateStructuredKey(
    group: MediaGroup,
    userEntityId: string,
    originalName: string,
  ): string {
    return MediaGroupHelper.generateS3Path(group, userEntityId, originalName);
  }
}
