import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VerificationDocument } from '../../users/entities/verification-document.entity';
import { User } from '../../users/entities/user.entity';
import {
  DocumentType,
  ReviewStatus,
} from '../../users/entities/verification.enum';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

@Injectable()
export class DocumentService {
  private readonly uploadDir = path.join(
    process.cwd(),
    'uploads',
    'verification',
  );

  constructor(
    @InjectRepository(VerificationDocument)
    private readonly verificationDocumentRepository: Repository<VerificationDocument>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {
    // 確保上傳目錄存在
    this.ensureUploadDirectory();
  }

  private ensureUploadDirectory() {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  // 生成安全的文件名
  private generateFileName(originalName: string): string {
    const timestamp = Date.now();
    const randomString = crypto.randomBytes(8).toString('hex');
    const extension = path.extname(originalName);
    const baseName = path.basename(originalName, extension);

    // 移除特殊字符
    const safeBaseName = baseName.replace(/[^a-zA-Z0-9]/g, '_');

    return `${safeBaseName}_${timestamp}_${randomString}${extension}`;
  }

  // 保存上傳的文件
  private async saveFile(file: Express.Multer.File): Promise<{
    fileName: string;
    filePath: string;
    fileSize: number;
    fileMimeType: string;
  }> {
    const fileName = this.generateFileName(file.originalname);
    const filePath = path.join(this.uploadDir, fileName);

    // 寫入文件
    await fs.promises.writeFile(filePath, file.buffer);

    return {
      fileName,
      filePath,
      fileSize: file.size,
      fileMimeType: file.mimetype,
    };
  }

  // 驗證文件類型
  private validateFileType(
    mimeType: string,
    documentType: DocumentType,
  ): boolean {
    const allowedTypes = {
      [DocumentType.ID_CARD_FRONT]: ['image/jpeg', 'image/png', 'image/jpg'],
      [DocumentType.ID_CARD_BACK]: ['image/jpeg', 'image/png', 'image/jpg'],
      [DocumentType.BUSINESS_LICENSE]: [
        'image/jpeg',
        'image/png',
        'image/jpg',
        'application/pdf',
      ],
      [DocumentType.TAX_REGISTRATION]: [
        'image/jpeg',
        'image/png',
        'image/jpg',
        'application/pdf',
      ],
      [DocumentType.BANK_STATEMENT]: [
        'image/jpeg',
        'image/png',
        'image/jpg',
        'application/pdf',
      ],
      [DocumentType.OTHER]: [
        'image/jpeg',
        'image/png',
        'image/jpg',
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ],
    };

    return allowedTypes[documentType]?.includes(mimeType) || false;
  }

  // 驗證文件大小
  private validateFileSize(
    fileSize: number,
    documentType: DocumentType,
  ): boolean {
    const maxSizes = {
      [DocumentType.ID_CARD_FRONT]: 5 * 1024 * 1024, // 5MB
      [DocumentType.ID_CARD_BACK]: 5 * 1024 * 1024, // 5MB
      [DocumentType.BUSINESS_LICENSE]: 10 * 1024 * 1024, // 10MB
      [DocumentType.TAX_REGISTRATION]: 10 * 1024 * 1024, // 10MB
      [DocumentType.BANK_STATEMENT]: 10 * 1024 * 1024, // 10MB
      [DocumentType.OTHER]: 10 * 1024 * 1024, // 10MB
    };

    return fileSize <= (maxSizes[documentType] || 10 * 1024 * 1024);
  }

  // 上傳驗證文件
  async uploadVerificationDocument(
    userId: string,
    file: Express.Multer.File,
    documentType: DocumentType,
    isPrimary: boolean = false,
  ) {
    // 驗證用戶存在
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('用戶不存在');
    }

    // 驗證文件類型
    if (!this.validateFileType(file.mimetype, documentType)) {
      throw new BadRequestException('不支持的文件類型');
    }

    // 驗證文件大小
    if (!this.validateFileSize(file.size, documentType)) {
      throw new BadRequestException('文件大小超過限制');
    }

    // 保存文件
    const fileInfo = await this.saveFile(file);

    // 創建文件記錄
    const document = this.verificationDocumentRepository.create({
      userId,
      documentType,
      isPrimary,
      ...fileInfo,
    });

    return await this.verificationDocumentRepository.save(document);
  }

  // 批量上傳文件
  async uploadMultipleDocuments(
    userId: string,
    files: Express.Multer.File[],
    documentTypes: DocumentType[],
  ) {
    if (files.length !== documentTypes.length) {
      throw new BadRequestException('文件和文件類型數量不匹配');
    }

    const uploadPromises = files.map((file, index) =>
      this.uploadVerificationDocument(userId, file, documentTypes[index]),
    );

    return await Promise.all(uploadPromises);
  }

  // 獲取用戶的所有驗證文件
  async getUserDocuments(userId: string) {
    const documents = await this.verificationDocumentRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });

    return documents;
  }

  // 獲取特定類型的文件
  async getDocumentsByType(userId: string, documentType: DocumentType) {
    const documents = await this.verificationDocumentRepository.find({
      where: { userId, documentType },
      order: { createdAt: 'DESC' },
    });

    return documents;
  }

  // 獲取單個文件
  async getDocument(documentId: string) {
    const document = await this.verificationDocumentRepository.findOne({
      where: { id: documentId },
      relations: ['user'],
    });

    if (!document) {
      throw new NotFoundException('文件不存在');
    }

    return document;
  }

  // 刪除文件
  async deleteDocument(documentId: string) {
    const document = await this.verificationDocumentRepository.findOne({
      where: { id: documentId },
    });

    if (!document) {
      throw new NotFoundException('文件不存在');
    }

    // 刪除物理文件
    try {
      if (fs.existsSync(document.filePath)) {
        await fs.promises.unlink(document.filePath);
      }
    } catch (error) {
      console.error('刪除文件時出錯:', error);
    }

    // 刪除數據庫記錄
    await this.verificationDocumentRepository.remove(document);

    return { message: '文件已刪除' };
  }

  // 更新文件審核狀態
  async updateDocumentReview(
    documentId: string,
    reviewStatus: ReviewStatus,
    reviewNotes?: string,
    reviewedBy?: string,
  ) {
    const document = await this.verificationDocumentRepository.findOne({
      where: { id: documentId },
    });

    if (!document) {
      throw new NotFoundException('文件不存在');
    }

    document.reviewStatus = reviewStatus;
    if (reviewNotes !== undefined) {
      document.reviewNotes = reviewNotes;
    }
    if (reviewedBy !== undefined) {
      document.reviewedBy = reviewedBy;
    }
    document.reviewedAt = new Date();

    return await this.verificationDocumentRepository.save(document);
  }

  // 設置主要文件
  async setPrimaryDocument(documentId: string) {
    const document = await this.verificationDocumentRepository.findOne({
      where: { id: documentId },
      relations: ['user'],
    });

    if (!document) {
      throw new NotFoundException('文件不存在');
    }

    // 重置同一用戶同一類型的所有文件的主要標記
    await this.verificationDocumentRepository.update(
      {
        userId: document.userId,
        documentType: document.documentType,
        isPrimary: true,
      },
      { isPrimary: false },
    );

    // 設置新的主要文件
    document.isPrimary = true;
    return await this.verificationDocumentRepository.save(document);
  }

  // 獲取文件內容
  async getDocumentContent(documentId: string) {
    const document = await this.verificationDocumentRepository.findOne({
      where: { id: documentId },
    });

    if (!document) {
      throw new NotFoundException('文件不存在');
    }

    if (!fs.existsSync(document.filePath)) {
      throw new NotFoundException('文件不存在於存儲中');
    }

    const fileBuffer = await fs.promises.readFile(document.filePath);

    return {
      buffer: fileBuffer,
      mimeType: document.fileMimeType,
      fileName: document.fileName,
    };
  }

  // 檢查用戶是否有特定類型的文件
  async hasDocumentType(
    userId: string,
    documentType: DocumentType,
  ): Promise<boolean> {
    const count = await this.verificationDocumentRepository.count({
      where: {
        userId,
        documentType,
        reviewStatus: ReviewStatus.APPROVED,
      },
    });

    return count > 0;
  }

  // 獲取待審核的文件
  async getPendingDocuments(skip: number = 0, take: number = 20) {
    const [documents, total] =
      await this.verificationDocumentRepository.findAndCount({
        where: { reviewStatus: ReviewStatus.PENDING },
        relations: ['user'],
        order: { createdAt: 'ASC' },
        skip,
        take,
      });

    return {
      documents,
      total,
      skip,
      take,
    };
  }

  // 獲取用戶的文件統計
  async getUserDocumentStats(userId: string) {
    const stats = await this.verificationDocumentRepository
      .createQueryBuilder('document')
      .select('document.documentType', 'type')
      .addSelect('COUNT(*)', 'count')
      .addSelect(
        'SUM(CASE WHEN document.reviewStatus = :approved THEN 1 ELSE 0 END)',
        'approved',
      )
      .addSelect(
        'SUM(CASE WHEN document.reviewStatus = :rejected THEN 1 ELSE 0 END)',
        'rejected',
      )
      .addSelect(
        'SUM(CASE WHEN document.reviewStatus = :pending THEN 1 ELSE 0 END)',
        'pending',
      )
      .where('document.userId = :userId', { userId })
      .setParameters({
        approved: ReviewStatus.APPROVED,
        rejected: ReviewStatus.REJECTED,
        pending: ReviewStatus.PENDING,
      })
      .groupBy('document.documentType')
      .getRawMany();

    return stats;
  }
}
