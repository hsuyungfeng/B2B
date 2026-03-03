import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '../../users/entities';
import { VerificationService } from '../services/verification.service';
import { DocumentService } from '../services/document.service';
import { ReviewService } from '../services/review.service';
import {
  VerificationLevel,
  VerificationStatus,
  DocumentType,
  ReviewStatus,
} from '../../users/entities/verification.enum';
import { UserVerification } from '../../users/entities/user-verification.entity';
import { SupplierCompanyInfo } from '../../users/entities/supplier-company-info.entity';

@ApiTags('驗證')
@Controller('verification')
@UseGuards(JwtAuthGuard)
export class VerificationController {
  constructor(
    private readonly verificationService: VerificationService,
    private readonly documentService: DocumentService,
    private readonly reviewService: ReviewService,
  ) {}

  @Get('user/:userId')
  @ApiOperation({ summary: '獲取用戶驗證狀態' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '成功獲取驗證狀態' })
  @ApiResponse({ status: 404, description: '用戶不存在' })
  async getUserVerification(@Param('userId') userId: string) {
    return await this.verificationService.getUserVerification(userId);
  }

  @Post('user/:userId')
  @ApiOperation({ summary: '創建或更新用戶驗證資料' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '成功創建驗證資料' })
  @ApiResponse({ status: 400, description: '驗證資料已存在' })
  async createUserVerification(
    @Param('userId') userId: string,
    @Body() data: Partial<UserVerification>,
  ) {
    return this.verificationService.createUserVerification(userId, data);
  }

  @Put('user/:userId/level')
  @ApiOperation({ summary: '更新驗證等級' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '成功更新驗證等級' })
  async updateVerificationLevel(
    @Param('userId') userId: string,
    @Body('level') level: VerificationLevel,
  ) {
    return await this.verificationService.updateVerificationLevel(
      userId,
      level,
    );
  }

  @Put('user/:userId/status')
  @ApiOperation({ summary: '更新驗證狀態' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '成功更新驗證狀態' })
  async updateVerificationStatus(
    @Param('userId') userId: string,
    @Body('status') status: VerificationStatus,
    @Body('rejectionReason') rejectionReason?: string,
    @Body('reviewedBy') reviewedBy?: string,
  ) {
    return await this.verificationService.updateVerificationStatus(
      userId,
      status,
      rejectionReason,
      reviewedBy,
    );
  }

  @Post('user/:userId/verify-email')
  @ApiOperation({ summary: '驗證郵箱' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '成功驗證郵箱' })
  async verifyEmail(@Param('userId') userId: string) {
    return await this.verificationService.verifyEmail(userId);
  }

  @Post('user/:userId/verify-app')
  @ApiOperation({ summary: '驗證APP' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '成功驗證APP' })
  async verifyApp(@Param('userId') userId: string) {
    return await this.verificationService.verifyApp(userId);
  }

  @Get('user/:userId/check-level/:level')
  @ApiOperation({ summary: '檢查是否達到特定驗證等級' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '檢查結果' })
  async hasVerificationLevel(
    @Param('userId') userId: string,
    @Param('level') level: VerificationLevel,
  ) {
    const hasLevel = await this.verificationService.hasVerificationLevel(
      userId,
      level,
    );
    return { hasLevel };
  }

  @Post('validate/id-number')
  @ApiOperation({ summary: '驗證身份證字號' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '驗證結果' })
  async validateIdNumber(@Body('idNumber') idNumber: string) {
    const isValid = this.verificationService.validateIdNumber(idNumber);
    return { isValid };
  }

  @Post('validate/tax-id')
  @ApiOperation({ summary: '驗證統一編號' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '驗證結果' })
  async validateTaxId(@Body('taxId') taxId: string) {
    const isValid = this.verificationService.validateTaxId(taxId);
    return { isValid };
  }

  @Post('validate/age')
  @ApiOperation({ summary: '驗證年齡' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '驗證結果' })
  async validateAge(
    @Body('birthDate') birthDate: string,
    @Body('minAge') minAge: number = 18,
  ) {
    const date = new Date(birthDate);
    const isValid = this.verificationService.validateAge(date, minAge);
    return { isValid, age: this.verificationService.calculateAge(date) };
  }

  // 供應商公司資料相關接口
  @Get('supplier/:userId/company-info')
  @ApiOperation({ summary: '獲取供應商公司資料' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '成功獲取公司資料' })
  async getSupplierCompanyInfo(@Param('userId') userId: string) {
    return await this.verificationService.getSupplierCompanyInfo(userId);
  }

  @Post('supplier/:userId/company-info')
  @ApiOperation({ summary: '創建供應商公司資料' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '成功創建公司資料' })
  async createSupplierCompanyInfo(
    @Param('userId') userId: string,
    @Body() data: Partial<SupplierCompanyInfo>,
  ) {
    return this.verificationService.createSupplierCompanyInfo(userId, data);
  }

  @Put('supplier/:userId/company-info')
  @ApiOperation({ summary: '更新供應商公司資料' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '成功更新公司資料' })
  async updateSupplierCompanyInfo(
    @Param('userId') userId: string,
    @Body() data: Partial<SupplierCompanyInfo>,
  ) {
    return this.verificationService.updateSupplierCompanyInfo(userId, data);
  }

  // 文件上傳相關接口
  @Post('user/:userId/documents/upload')
  @ApiOperation({ summary: '上傳驗證文件' })
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        documentType: {
          type: 'string',
          enum: Object.values(DocumentType),
        },
        isPrimary: {
          type: 'boolean',
          default: false,
        },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  async uploadDocument(
    @Param('userId') userId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('documentType') documentType: DocumentType,
    @Body('isPrimary') isPrimary: boolean = false,
  ) {
    return await this.documentService.uploadVerificationDocument(
      userId,
      file,
      documentType,
      isPrimary,
    );
  }

  @Post('user/:userId/documents/upload-multiple')
  @ApiOperation({ summary: '批量上傳驗證文件' })
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: {
            type: 'string',
            format: 'binary',
          },
        },
        documentTypes: {
          type: 'array',
          items: {
            type: 'string',
            enum: Object.values(DocumentType),
          },
        },
      },
    },
  })
  @UseInterceptors(FilesInterceptor('files'))
  async uploadMultipleDocuments(
    @Param('userId') userId: string,
    @UploadedFiles() files: Express.Multer.File[],
    @Body('documentTypes') documentTypes: DocumentType[],
  ) {
    return await this.documentService.uploadMultipleDocuments(
      userId,
      files,
      documentTypes,
    );
  }

  @Get('user/:userId/documents')
  @ApiOperation({ summary: '獲取用戶的所有驗證文件' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '成功獲取文件列表' })
  async getUserDocuments(@Param('userId') userId: string) {
    return await this.documentService.getUserDocuments(userId);
  }

  @Get('user/:userId/documents/:documentType')
  @ApiOperation({ summary: '獲取特定類型的文件' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '成功獲取文件' })
  async getDocumentsByType(
    @Param('userId') userId: string,
    @Param('documentType') documentType: DocumentType,
  ) {
    return await this.documentService.getDocumentsByType(userId, documentType);
  }

  @Get('documents/:documentId')
  @ApiOperation({ summary: '獲取單個文件信息' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '成功獲取文件信息' })
  async getDocument(@Param('documentId') documentId: string) {
    return await this.documentService.getDocument(documentId);
  }

  @Get('documents/:documentId/content')
  @ApiOperation({ summary: '獲取文件內容' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '成功獲取文件內容' })
  async getDocumentContent(@Param('documentId') documentId: string) {
    return await this.documentService.getDocumentContent(documentId);
  }

  @Delete('documents/:documentId')
  @ApiOperation({ summary: '刪除文件' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '成功刪除文件' })
  async deleteDocument(@Param('documentId') documentId: string) {
    return await this.documentService.deleteDocument(documentId);
  }

  @Put('documents/:documentId/primary')
  @ApiOperation({ summary: '設置主要文件' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '成功設置主要文件' })
  async setPrimaryDocument(@Param('documentId') documentId: string) {
    return await this.documentService.setPrimaryDocument(documentId);
  }

  @Put('documents/:documentId/review')
  @ApiOperation({ summary: '審核文件' })
  @ApiBearerAuth()
  @Roles(UserRole.SUPER_ADMIN)
  @UseGuards(RolesGuard)
  @ApiResponse({ status: 200, description: '成功審核文件' })
  async reviewDocument(
    @Param('documentId') documentId: string,
    @Body('status') status: ReviewStatus,
    @Body('reviewNotes') reviewNotes?: string,
    @Body('reviewedBy') reviewedBy?: string,
  ) {
    return await this.documentService.updateDocumentReview(
      documentId,
      status,
      reviewNotes,
      reviewedBy,
    );
  }

  // 審核相關接口（管理員專用）
  @Get('admin/pending-verifications')
  @ApiOperation({ summary: '獲取待審核的用戶驗證' })
  @ApiBearerAuth()
  @Roles(UserRole.SUPER_ADMIN)
  @UseGuards(RolesGuard)
  @ApiResponse({ status: 200, description: '成功獲取待審核列表' })
  async getPendingVerifications(
    @Query('skip') skip: number = 0,
    @Query('take') take: number = 20,
  ) {
    return await this.reviewService.getPendingVerifications(skip, take);
  }

  @Get('admin/pending-documents')
  @ApiOperation({ summary: '獲取待審核的文件' })
  @ApiBearerAuth()
  @Roles(UserRole.SUPER_ADMIN)
  @UseGuards(RolesGuard)
  @ApiResponse({ status: 200, description: '成功獲取待審核文件' })
  async getPendingDocuments(
    @Query('skip') skip: number = 0,
    @Query('take') take: number = 20,
  ) {
    return await this.reviewService.getPendingDocuments(skip, take);
  }

  @Put('admin/user/:userId/review')
  @ApiOperation({ summary: '審核用戶驗證' })
  @ApiBearerAuth()
  @Roles(UserRole.SUPER_ADMIN)
  @UseGuards(RolesGuard)
  @ApiResponse({ status: 200, description: '成功審核用戶驗證' })
  async reviewUserVerification(
    @Param('userId') userId: string,
    @Body('status') status: VerificationStatus,
    @Body('rejectionReason') rejectionReason?: string,
    @Body('reviewedBy') reviewedBy?: string,
  ) {
    return await this.reviewService.reviewUserVerification(
      userId,
      status,
      rejectionReason,
      reviewedBy,
    );
  }

  @Post('admin/batch-review-verifications')
  @ApiOperation({ summary: '批量審核用戶驗證' })
  @ApiBearerAuth()
  @Roles(UserRole.SUPER_ADMIN)
  @UseGuards(RolesGuard)
  @ApiResponse({ status: 200, description: '成功批量審核' })
  async batchReviewVerifications(
    @Body('userIds') userIds: string[],
    @Body('status') status: VerificationStatus,
    @Body('rejectionReason') rejectionReason?: string,
    @Body('reviewedBy') reviewedBy?: string,
  ) {
    return await this.reviewService.batchReviewVerifications(
      userIds,
      status,
      rejectionReason,
      reviewedBy,
    );
  }

  @Post('admin/batch-review-documents')
  @ApiOperation({ summary: '批量審核文件' })
  @ApiBearerAuth()
  @Roles(UserRole.SUPER_ADMIN)
  @UseGuards(RolesGuard)
  @ApiResponse({ status: 200, description: '成功批量審核文件' })
  async batchReviewDocuments(
    @Body('documentIds') documentIds: string[],
    @Body('status') status: ReviewStatus,
    @Body('reviewNotes') reviewNotes?: string,
    @Body('reviewedBy') reviewedBy?: string,
  ) {
    return await this.reviewService.batchReviewDocuments(
      documentIds,
      status,
      reviewNotes,
      reviewedBy,
    );
  }

  @Get('admin/stats')
  @ApiOperation({ summary: '獲取審核統計' })
  @ApiBearerAuth()
  @Roles(UserRole.SUPER_ADMIN)
  @UseGuards(RolesGuard)
  @ApiResponse({ status: 200, description: '成功獲取統計數據' })
  async getReviewStats() {
    return await this.reviewService.getReviewStats();
  }

  @Get('admin/user/:userId/history')
  @ApiOperation({ summary: '獲取用戶審核歷史' })
  @ApiBearerAuth()
  @Roles(UserRole.SUPER_ADMIN)
  @UseGuards(RolesGuard)
  @ApiResponse({ status: 200, description: '成功獲取審核歷史' })
  async getUserReviewHistory(@Param('userId') userId: string) {
    return await this.reviewService.getUserReviewHistory(userId);
  }

  @Post('admin/check-expired')
  @ApiOperation({ summary: '檢查過期驗證' })
  @ApiBearerAuth()
  @Roles(UserRole.SUPER_ADMIN)
  @UseGuards(RolesGuard)
  @ApiResponse({ status: 200, description: '成功檢查過期驗證' })
  async checkExpiredVerifications() {
    return await this.reviewService.checkExpiredVerifications();
  }

  @Get('admin/expiring')
  @ApiOperation({ summary: '獲取即將過期的驗證' })
  @ApiBearerAuth()
  @Roles(UserRole.SUPER_ADMIN)
  @UseGuards(RolesGuard)
  @ApiResponse({ status: 200, description: '成功獲取即將過期驗證' })
  async getExpiringVerifications(@Query('days') days: number = 30) {
    return await this.reviewService.getExpiringVerifications(days);
  }

  @Post('user/:userId/resubmit')
  @ApiOperation({ summary: '重新提交驗證' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '成功重新提交' })
  async resubmitVerification(@Param('userId') userId: string) {
    return await this.reviewService.resubmitVerification(userId);
  }

  @Post('documents/:documentId/resubmit')
  @ApiOperation({ summary: '重新提交文件' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: '成功重新提交文件' })
  async resubmitDocument(@Param('documentId') documentId: string) {
    return await this.reviewService.resubmitDocument(documentId);
  }
}
