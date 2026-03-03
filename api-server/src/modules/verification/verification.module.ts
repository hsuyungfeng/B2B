import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import * as path from 'path';
import * as crypto from 'crypto';

import { User } from '../users/entities/user.entity';
import { UserVerification } from '../users/entities/user-verification.entity';
import { VerificationDocument } from '../users/entities/verification-document.entity';
import { SupplierCompanyInfo } from '../users/entities/supplier-company-info.entity';

import { VerificationController } from './controllers/verification.controller';
import { VerificationService } from './services/verification.service';
import { DocumentService } from './services/document.service';
import { ReviewService } from './services/review.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      UserVerification,
      VerificationDocument,
      SupplierCompanyInfo,
    ]),
    MulterModule.register({
      storage: diskStorage({
        destination: (req, file, cb) => {
          const uploadDir = path.join(process.cwd(), 'uploads', 'verification');
          cb(null, uploadDir);
        },
        filename: (req, file, cb) => {
          const timestamp = Date.now();
          const randomString = crypto.randomBytes(8).toString('hex');
          const extension = path.extname(file.originalname);
          const baseName = path.basename(file.originalname, extension);
          const safeBaseName = baseName.replace(/[^a-zA-Z0-9]/g, '_');
          const fileName = `${safeBaseName}_${timestamp}_${randomString}${extension}`;
          cb(null, fileName);
        },
      }),
      limits: {
        fileSize: 10 * 1024 * 1024, // 10MB
      },
      fileFilter: (req, file, cb) => {
        const allowedMimeTypes = [
          'image/jpeg',
          'image/png',
          'image/jpg',
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ];

        if (allowedMimeTypes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error('不支持的文件類型'), false);
        }
      },
    }),
  ],
  controllers: [VerificationController],
  providers: [VerificationService, DocumentService, ReviewService],
  exports: [VerificationService, DocumentService, ReviewService],
})
export class VerificationModule {}
