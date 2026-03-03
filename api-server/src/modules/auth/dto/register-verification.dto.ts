import {
  IsEmail,
  IsOptional,
  IsString,
  MinLength,
  IsEnum,
  IsDateString,
  IsBoolean,
  IsNumber,
  IsArray,
  ValidateIf,
  Matches,
} from 'class-validator';
import { UserRole } from '../../users/entities';
import { Type } from 'class-transformer';

export class RegisterVerificationDto {
  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  companyName?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[0-9]{8}$/, { message: '統一編號必須為8位數字' })
  taxId?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  contactPerson?: string;

  @IsOptional()
  @IsString()
  area?: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsString()
  lineId?: string;

  @IsOptional()
  @IsString()
  bankAccount?: string;

  // 新增驗證字段
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z][1-2]\d{8}$/, { message: '身份證字號格式不正確' })
  idNumber?: string;

  @IsOptional()
  @IsDateString()
  birthDate?: string;

  @IsOptional()
  @IsString()
  companyAddress?: string;

  @IsOptional()
  @IsString()
  companyPhone?: string;

  @IsOptional()
  @IsString()
  companyType?: string;

  @IsOptional()
  @IsString()
  businessScope?: string;

  @IsOptional()
  @IsDateString()
  establishmentDate?: string;

  @IsOptional()
  @IsNumber()
  capitalAmount?: number;

  @IsOptional()
  @IsNumber()
  employeeCount?: number;

  @IsOptional()
  @IsString()
  bankName?: string;

  @IsOptional()
  @IsString()
  bankAccountNumber?: string;

  @IsOptional()
  @IsString()
  bankAccountHolder?: string;

  @IsOptional()
  @IsString()
  contactEmail?: string;

  @IsOptional()
  @IsString()
  website?: string;

  @IsOptional()
  @IsBoolean()
  acceptTerms?: boolean;

  @IsOptional()
  @IsBoolean()
  acceptPrivacyPolicy?: boolean;

  @IsOptional()
  @IsBoolean()
  acceptMarketing?: boolean;

  // 文件上傳相關字段
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  documentFiles?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  documentTypes?: string[];

  // 驗證級別
  @IsOptional()
  @IsString()
  requestedVerificationLevel?: string;

  // 供應商特定字段驗證
  @ValidateIf((o) => o.role === UserRole.SUPPLIER)
  @IsString()
  supplierCompanyName?: string;

  @ValidateIf((o) => o.role === UserRole.SUPPLIER)
  @IsString()
  @Matches(/^[0-9]{8}$/, { message: '統一編號必須為8位數字' })
  supplierTaxId?: string;

  @ValidateIf((o) => o.role === UserRole.SUPPLIER)
  @IsString()
  supplierBusinessLicense?: string;
}
