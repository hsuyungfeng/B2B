import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, Between } from 'typeorm';
import { UserVerification } from '../../users/entities/user-verification.entity';
import { VerificationDocument } from '../../users/entities/verification-document.entity';
import { User } from '../../users/entities/user.entity';
import {
  VerificationLevel,
  VerificationStatus,
  ReviewStatus,
} from '../../users/entities/verification.enum';
import { UserStatus } from '../../users/entities/user-role.enum';

@Injectable()
export class ReviewService {
  constructor(
    @InjectRepository(UserVerification)
    private readonly userVerificationRepository: Repository<UserVerification>,
    @InjectRepository(VerificationDocument)
    private readonly verificationDocumentRepository: Repository<VerificationDocument>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // 獲取待審核的用戶驗證
  async getPendingVerifications(skip: number = 0, take: number = 20) {
    const [verifications, total] =
      await this.userVerificationRepository.findAndCount({
        where: { verificationStatus: VerificationStatus.PENDING },
        relations: ['user'],
        order: { createdAt: 'ASC' },
        skip,
        take,
      });

    return {
      verifications,
      total,
      skip,
      take,
    };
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

  // 審核用戶驗證
  async reviewUserVerification(
    userId: string,
    status: VerificationStatus,
    rejectionReason?: string,
    reviewedBy: string = 'system',
  ) {
    const verification = await this.userVerificationRepository.findOne({
      where: { userId },
      relations: ['user'],
    });

    if (!verification) {
      throw new NotFoundException('驗證記錄不存在');
    }

    if (verification.verificationStatus !== VerificationStatus.PENDING) {
      throw new BadRequestException('驗證記錄不是待審核狀態');
    }

    // 更新驗證狀態
    verification.verificationStatus = status;
    if (rejectionReason !== undefined) {
      verification.rejectionReason = rejectionReason;
    }
    verification.reviewedBy = reviewedBy;
    verification.reviewedAt = new Date();

    // 如果通過審核，根據驗證等級設置有效期
    if (status === VerificationStatus.VERIFIED) {
      const expiryDate = new Date();

      switch (verification.verificationLevel) {
        case VerificationLevel.LEVEL_1:
          expiryDate.setFullYear(expiryDate.getFullYear() + 1); // 1年有效期
          break;
        case VerificationLevel.LEVEL_2:
          expiryDate.setFullYear(expiryDate.getFullYear() + 2); // 2年有效期
          break;
        case VerificationLevel.LEVEL_3:
          expiryDate.setFullYear(expiryDate.getFullYear() + 3); // 3年有效期
          break;
        default:
          expiryDate.setFullYear(expiryDate.getFullYear() + 1); // 默認1年
      }

      verification.verificationExpiresAt = expiryDate;
    }

    const updatedVerification =
      await this.userVerificationRepository.save(verification);

    // 如果驗證通過，更新用戶狀態
    if (status === VerificationStatus.VERIFIED && verification.user) {
      await this.userRepository.update(
        { id: userId },
        { status: UserStatus.ACTIVE },
      );
    }

    return updatedVerification;
  }

  // 審核文件
  async reviewDocument(
    documentId: string,
    status: ReviewStatus,
    reviewNotes?: string,
    reviewedBy: string = 'system',
  ) {
    const document = await this.verificationDocumentRepository.findOne({
      where: { id: documentId },
      relations: ['user'],
    });

    if (!document) {
      throw new NotFoundException('文件不存在');
    }

    if (document.reviewStatus !== ReviewStatus.PENDING) {
      throw new BadRequestException('文件不是待審核狀態');
    }

    document.reviewStatus = status;
    if (reviewNotes !== undefined) {
      document.reviewNotes = reviewNotes;
    }
    document.reviewedBy = reviewedBy;
    document.reviewedAt = new Date();

    const updatedDocument =
      await this.verificationDocumentRepository.save(document);

    // 如果文件審核通過，檢查用戶是否可以升級驗證等級
    if (status === ReviewStatus.APPROVED && document.user) {
      await this.checkAndUpgradeVerificationLevel(document.user.id);
    }

    return updatedDocument;
  }

  // 檢查並升級驗證等級
  private async checkAndUpgradeVerificationLevel(userId: string) {
    const verification = await this.userVerificationRepository.findOne({
      where: { userId },
    });

    if (!verification) {
      return;
    }

    // 獲取用戶的所有已批准文件
    const approvedDocuments = await this.verificationDocumentRepository.find({
      where: {
        userId,
        reviewStatus: ReviewStatus.APPROVED,
      },
    });

    // 檢查是否滿足 LEVEL_2 要求（身份證正反面）
    const hasIdCardFront = approvedDocuments.some(
      (doc) => doc.documentType === 'id_card_front',
    );
    const hasIdCardBack = approvedDocuments.some(
      (doc) => doc.documentType === 'id_card_back',
    );

    if (hasIdCardFront && hasIdCardBack) {
      if (verification.verificationLevel === VerificationLevel.LEVEL_1) {
        verification.verificationLevel = VerificationLevel.LEVEL_2;
        await this.userVerificationRepository.save(verification);
      }
    }

    // 檢查是否滿足 LEVEL_3 要求（營業執照或稅務登記證）
    const hasBusinessLicense = approvedDocuments.some(
      (doc) => doc.documentType === 'business_license',
    );
    const hasTaxRegistration = approvedDocuments.some(
      (doc) => doc.documentType === 'tax_registration',
    );

    if (
      (hasBusinessLicense || hasTaxRegistration) &&
      verification.idNumber &&
      verification.taxId
    ) {
      if (verification.verificationLevel === VerificationLevel.LEVEL_2) {
        verification.verificationLevel = VerificationLevel.LEVEL_3;
        await this.userVerificationRepository.save(verification);
      }
    }
  }

  // 批量審核用戶驗證
  async batchReviewVerifications(
    userIds: string[],
    status: VerificationStatus,
    rejectionReason?: string,
    reviewedBy: string = 'system',
  ) {
    const results: Array<{
      userId: string;
      success: boolean;
      data?: UserVerification;
      error?: string;
    }> = [];

    for (const userId of userIds) {
      try {
        const result = await this.reviewUserVerification(
          userId,
          status,
          rejectionReason,
          reviewedBy,
        );
        results.push({ userId, success: true, data: result });
      } catch (error: any) {
        results.push({
          userId,
          success: false,
          error: error.message,
        });
      }
    }

    return results;
  }

  // 批量審核文件
  async batchReviewDocuments(
    documentIds: string[],
    status: ReviewStatus,
    reviewNotes?: string,
    reviewedBy: string = 'system',
  ) {
    const results: Array<{
      documentId: string;
      success: boolean;
      data?: VerificationDocument;
      error?: string;
    }> = [];

    for (const documentId of documentIds) {
      try {
        const result = await this.reviewDocument(
          documentId,
          status,
          reviewNotes,
          reviewedBy,
        );
        results.push({ documentId, success: true, data: result });
      } catch (error: any) {
        results.push({
          documentId,
          success: false,
          error: error.message,
        });
      }
    }

    return results;
  }

  // 獲取審核統計
  async getReviewStats() {
    const verificationStats = await this.userVerificationRepository
      .createQueryBuilder('verification')
      .select('verification.verificationStatus', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('verification.verificationStatus')
      .getRawMany();

    const documentStats = await this.verificationDocumentRepository
      .createQueryBuilder('document')
      .select('document.reviewStatus', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('document.reviewStatus')
      .getRawMany();

    const levelStats = await this.userVerificationRepository
      .createQueryBuilder('verification')
      .select('verification.verificationLevel', 'level')
      .addSelect('COUNT(*)', 'count')
      .groupBy('verification.verificationLevel')
      .getRawMany();

    return {
      verificationStats,
      documentStats,
      levelStats,
    };
  }

  // 獲取用戶的審核歷史
  async getUserReviewHistory(userId: string) {
    const verificationHistory = await this.userVerificationRepository.findOne({
      where: { userId },
      select: [
        'verificationStatus',
        'reviewedBy',
        'reviewedAt',
        'rejectionReason',
      ],
    });

    const documentHistory = await this.verificationDocumentRepository.find({
      where: { userId },
      select: [
        'documentType',
        'reviewStatus',
        'reviewedBy',
        'reviewedAt',
        'reviewNotes',
      ],
      order: { reviewedAt: 'DESC' },
    });

    return {
      verification: verificationHistory,
      documents: documentHistory,
    };
  }

  // 重新提交驗證
  async resubmitVerification(userId: string) {
    const verification = await this.userVerificationRepository.findOne({
      where: { userId },
    });

    if (!verification) {
      throw new NotFoundException('驗證記錄不存在');
    }

    if (verification.verificationStatus !== VerificationStatus.REJECTED) {
      throw new BadRequestException('只有被拒絕的驗證可以重新提交');
    }

    verification.verificationStatus = VerificationStatus.PENDING;
    verification.rejectionReason = null;
    verification.reviewedBy = null;
    verification.reviewedAt = null;

    return await this.userVerificationRepository.save(verification);
  }

  // 重新提交文件
  async resubmitDocument(documentId: string) {
    const document = await this.verificationDocumentRepository.findOne({
      where: { id: documentId },
    });

    if (!document) {
      throw new NotFoundException('文件不存在');
    }

    if (document.reviewStatus !== ReviewStatus.REJECTED) {
      throw new BadRequestException('只有被拒絕的文件可以重新提交');
    }

    document.reviewStatus = ReviewStatus.PENDING;
    document.reviewNotes = null;
    document.reviewedBy = null;
    document.reviewedAt = null;

    return await this.verificationDocumentRepository.save(document);
  }

  // 檢查驗證是否過期
  async checkExpiredVerifications() {
    const now = new Date();
    const expiredVerifications = await this.userVerificationRepository.find({
      where: {
        verificationStatus: VerificationStatus.VERIFIED,
        verificationExpiresAt: LessThan(now),
      },
    });

    const results: UserVerification[] = [];

    for (const verification of expiredVerifications) {
      verification.verificationStatus = VerificationStatus.EXPIRED;
      const updated = await this.userVerificationRepository.save(verification);
      results.push(updated);
    }

    return results;
  }

  // 獲取即將過期的驗證
  async getExpiringVerifications(daysThreshold: number = 30) {
    const now = new Date();
    const thresholdDate = new Date(now);
    thresholdDate.setDate(thresholdDate.getDate() + daysThreshold);

    const expiringVerifications = await this.userVerificationRepository.find({
      where: {
        verificationStatus: VerificationStatus.VERIFIED,
        verificationExpiresAt: Between(now, thresholdDate),
      },
      relations: ['user'],
      order: { verificationExpiresAt: 'ASC' },
    });

    return expiringVerifications;
  }
}
