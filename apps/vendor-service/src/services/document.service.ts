import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Express } from 'express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  VendorDocument,
  DocumentType,
} from '../entities/vendor-document.entity';

@Injectable()
export class DocumentService {
  constructor(
    @InjectRepository(VendorDocument)
    private documentRepository: Repository<VendorDocument>,
  ) {}

  async saveDocument(
    vendorId: string,
    documentType: DocumentType,
    fileName: string,
    filePath: string,
    mimeType: string,
    fileSize: number,
  ): Promise<VendorDocument> {
    // Check if document type already exists for this vendor
    const existingDocument = await this.documentRepository.findOne({
      where: { vendorId, documentType },
    });

    if (existingDocument) {
      // Update existing document
      existingDocument.fileName = fileName;
      existingDocument.filePath = filePath;
      existingDocument.mimeType = mimeType;
      existingDocument.fileSize = fileSize;
      existingDocument.verificationStatus = 'pending_review';
      existingDocument.rejectionReason = undefined;
      return this.documentRepository.save(existingDocument);
    } else {
      // Create new document
      const document = this.documentRepository.create({
        vendorId,
        documentType,
        fileName,
        filePath,
        mimeType,
        fileSize,
        verificationStatus: 'pending_review',
      });
      return this.documentRepository.save(document);
    }
  }

  async getDocumentsByVendorId(vendorId: string): Promise<VendorDocument[]> {
    return this.documentRepository.find({
      where: { vendorId },
      order: { uploadedAt: 'DESC' },
    });
  }

  async deleteDocument(id: string, vendorId: string): Promise<void> {
    const document = await this.documentRepository.findOne({
      where: { id, vendorId },
    });

    if (!document) {
      throw new NotFoundException('Document not found');
    }

    await this.documentRepository.remove(document);
  }

  async validateDocumentRequirements(vendorId: string): Promise<{
    isComplete: boolean;
    missingDocuments: DocumentType[];
    uploadedDocuments: VendorDocument[];
  }> {
    const requiredDocuments = [
      DocumentType.GST_CERTIFICATE,
      DocumentType.PAN_CARD,
      DocumentType.BUSINESS_LICENSE,
      DocumentType.BANK_STATEMENT, // Cancelled cheque or bank proof
    ];

    const uploadedDocuments = await this.getDocumentsByVendorId(vendorId);
    const uploadedTypes = uploadedDocuments.map((doc) => doc.documentType);

    const missingDocuments = requiredDocuments.filter(
      (type) => !uploadedTypes.includes(type),
    );

    return {
      isComplete: missingDocuments.length === 0,
      missingDocuments,
      uploadedDocuments,
    };
  }

  async getDocumentById(id: string): Promise<VendorDocument | null> {
    return this.documentRepository.findOne({ where: { id } });
  }

  validateFileType(file: Express.Multer.File): void {
    const allowedMimeTypes = [
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/png',
    ];

    const allowedExtensions = ['.pdf', '.jpg', '.jpeg', '.png'];
    const maxFileSize = 5 * 1024 * 1024; // 5MB

    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        'Invalid file type. Only PDF, JPG, and PNG files are allowed.',
      );
    }

    const extension = file.originalname
      .toLowerCase()
      .substring(file.originalname.lastIndexOf('.'));
    if (!allowedExtensions.includes(extension)) {
      throw new BadRequestException(
        'Invalid file extension. Only .pdf, .jpg, .jpeg, and .png files are allowed.',
      );
    }

    if (file.size > maxFileSize) {
      throw new BadRequestException(
        'File too large. Maximum file size is 5MB.',
      );
    }
  }
}
