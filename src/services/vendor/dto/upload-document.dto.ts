import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { DocumentType } from '../../../database/vendor/entities/vendor-document.entity';

export class UploadDocumentDto {
  @ApiProperty({
    enum: DocumentType,
    description: 'Type of document being uploaded',
    example: DocumentType.GST_CERTIFICATE,
  })
  @IsEnum(DocumentType)
  documentType: DocumentType;
}
