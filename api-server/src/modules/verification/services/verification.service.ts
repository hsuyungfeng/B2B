import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { UserVerification } from '../../users/entities/user-verification.entity';
import { VerificationDocument } from '../../users/entities/verification-document.entity';
import { SupplierCompanyInfo } from '../../users/entities/supplier-company-info.entity';
import {
  VerificationLevel,
  VerificationStatus,
  DocumentType,
  ReviewStatus,
} from '../../users/entities/verification.enum';

@Injectable()
export class VerificationService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(UserVerification)
    private readonly userVerificationRepository: Repository<UserVerification>,
    @InjectRepository(VerificationDocument)
    private readonly verificationDocumentRepository: Repository<VerificationDocument>,
    @InjectRepository(SupplierCompanyInfo)
    private readonly supplierCompanyInfoRepository: Repository<SupplierCompanyInfo>,
  ) {}

  // 創建用戶驗證記錄
  async createUserVerification(
    userId: string,
    data: Partial<UserVerification>,
  ) {
    const existing = await this.userVerificationRepository.findOne({
      where: { userId },
    });

    if (existing) {
      throw new BadRequestException('用戶驗證記錄已存在');
    }

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('用戶不存在');
    }

    const verification = this.userVerificationRepository.create({
      userId,
      ...data,
    });

    return await this.userVerificationRepository.save(verification);
  }

  // 驗證身份證字號
  validateIdNumber(idNumber: string): boolean {
    // 台灣身份證字號驗證規則
    const idPattern = /^[A-Z][1-2]\d{8}$/;
    if (!idPattern.test(idNumber)) {
      return false;
    }

    // 驗證碼計算
    const letters = 'ABCDEFGHJKLMNPQRSTUVXYWZIO';
    const firstChar = idNumber.charAt(0);
    const firstCharValue = letters.indexOf(firstChar) + 10;
    const firstDigit = Math.floor(firstCharValue / 10);
    const secondDigit = firstCharValue % 10;

    let sum = firstDigit + secondDigit * 9;
    for (let i = 1; i <= 8; i++) {
      sum += parseInt(idNumber.charAt(i)) * (8 - i + 1);
    }
    sum += parseInt(idNumber.charAt(9));

    return sum % 10 === 0;
  }

  // 驗證統一編號
  validateTaxId(taxId: string): boolean {
    // 台灣統一編號驗證規則
    if (!/^\d{8}$/.test(taxId)) {
      return false;
    }

    const weights = [1, 2, 1, 2, 1, 2, 4, 1];
    let sum = 0;

    for (let i = 0; i < 8; i++) {
      let digit = parseInt(taxId.charAt(i)) * weights[i];
      if (digit >= 10) {
        digit = Math.floor(digit / 10) + (digit % 10);
      }
      sum += digit;
    }

    // 檢查是否為7的倍數或特殊情況（第7位為7）
    if (sum % 10 === 0) {
      return true;
    }

    if (parseInt(taxId.charAt(6)) === 7 && (sum + 1) % 10 === 0) {
      return true;
    }

    return false;
  }

  // 計算年齡
  calculateAge(birthDate: Date): number {
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    return age;
  }

  // 驗證年齡
  validateAge(birthDate: Date, minAge: number = 18): boolean {
    const age = this.calculateAge(birthDate);
    return age >= minAge;
  }

  // 更新驗證等級
  async updateVerificationLevel(userId: string, level: VerificationLevel) {
    const verification = await this.userVerificationRepository.findOne({
      where: { userId },
    });

    if (!verification) {
      throw new NotFoundException('驗證記錄不存在');
    }

    verification.verificationLevel = level;
    return await this.userVerificationRepository.save(verification);
  }

  // 更新驗證狀態
  async updateVerificationStatus(
    userId: string,
    status: VerificationStatus,
    rejectionReason?: string,
    reviewedBy?: string,
  ) {
    const verification = await this.userVerificationRepository.findOne({
      where: { userId },
    });

    if (!verification) {
      throw new NotFoundException('驗證記錄不存在');
    }

    verification.verificationStatus = status;
    if (rejectionReason !== undefined) {
      verification.rejectionReason = rejectionReason;
    }
    if (reviewedBy !== undefined) {
      verification.reviewedBy = reviewedBy;
    }
    verification.reviewedAt = new Date();

    return await this.userVerificationRepository.save(verification);
  }

  // 驗證郵箱
  async verifyEmail(userId: string) {
    const verification = await this.userVerificationRepository.findOne({
      where: { userId },
    });

    if (!verification) {
      throw new NotFoundException('驗證記錄不存在');
    }

    verification.isVerifiedByEmail = true;
    verification.emailVerifiedAt = new Date();

    // 如果已通過APP驗證，則升級到LEVEL_1
    if (verification.isVerifiedByApp) {
      verification.verificationLevel = VerificationLevel.LEVEL_1;
    }

    return await this.userVerificationRepository.save(verification);
  }

  // 驗證APP
  async verifyApp(userId: string) {
    const verification = await this.userVerificationRepository.findOne({
      where: { userId },
    });

    if (!verification) {
      throw new NotFoundException('驗證記錄不存在');
    }

    verification.isVerifiedByApp = true;
    verification.appVerifiedAt = new Date();

    // 如果已通過郵箱驗證，則升級到LEVEL_1
    if (verification.isVerifiedByEmail) {
      verification.verificationLevel = VerificationLevel.LEVEL_1;
    }

    return await this.userVerificationRepository.save(verification);
  }

  // 獲取用戶驗證狀態
  async getUserVerification(userId: string) {
    const verification = await this.userVerificationRepository.findOne({
      where: { userId },
      relations: ['user'],
    });

    if (!verification) {
      throw new NotFoundException('驗證記錄不存在');
    }

    return verification;
  }

  // 檢查是否達到特定驗證等級
  async hasVerificationLevel(
    userId: string,
    level: VerificationLevel,
  ): Promise<boolean> {
    const verification = await this.userVerificationRepository.findOne({
      where: { userId },
    });

    if (!verification) {
      return false;
    }

    // 將等級轉換為數字進行比較
    const levelMap = {
      [VerificationLevel.LEVEL_0]: 0,
      [VerificationLevel.LEVEL_1]: 1,
      [VerificationLevel.LEVEL_2]: 2,
      [VerificationLevel.LEVEL_3]: 3,
    };

    const currentLevel = levelMap[verification.verificationLevel];
    const requiredLevel = levelMap[level];

    return currentLevel >= requiredLevel;
  }

  // 創建供應商公司資料
  async createSupplierCompanyInfo(
    userId: string,
    data: Partial<SupplierCompanyInfo>,
  ) {
    const existing = await this.supplierCompanyInfoRepository.findOne({
      where: { userId },
    });

    if (existing) {
      throw new BadRequestException('供應商公司資料已存在');
    }

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('用戶不存在');
    }

    if (user.role !== 'supplier') {
      throw new BadRequestException('只有供應商可以創建公司資料');
    }

    const companyInfo = this.supplierCompanyInfoRepository.create({
      userId,
      ...data,
    });

    return await this.supplierCompanyInfoRepository.save(companyInfo);
  }

  // 更新供應商公司資料
  async updateSupplierCompanyInfo(
    userId: string,
    data: Partial<SupplierCompanyInfo>,
  ) {
    const companyInfo = await this.supplierCompanyInfoRepository.findOne({
      where: { userId },
    });

    if (!companyInfo) {
      throw new NotFoundException('供應商公司資料不存在');
    }

    Object.assign(companyInfo, data);
    return await this.supplierCompanyInfoRepository.save(companyInfo);
  }

  // 獲取供應商公司資料
  async getSupplierCompanyInfo(userId: string) {
    const companyInfo = await this.supplierCompanyInfoRepository.findOne({
      where: { userId },
      relations: ['user'],
    });

    if (!companyInfo) {
      throw new NotFoundException('供應商公司資料不存在');
    }

    return companyInfo;
  }
}
