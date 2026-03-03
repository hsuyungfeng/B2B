import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNumber,
  IsOptional,
  IsEnum,
  IsPositive,
} from 'class-validator';
import { Type } from 'class-transformer';
import { UserRole } from '../../users/entities/user-role.enum';
import { MonthlyPlatformFeeStatus } from '../entities/monthly-platform-fee.entity';
import { ActivationFeeStatus } from '../entities/account-activation-fee.entity';

export class CalculateMonthlyFeeDto {
  @ApiProperty({
    description: '用戶ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  userId: string;

  @ApiProperty({
    description: '用戶類型',
    enum: UserRole,
    example: UserRole.SUPPLIER,
  })
  @IsEnum(UserRole)
  userType: UserRole;

  @ApiProperty({
    description: '月份（格式：YYYY-MM）',
    example: '2024-01',
  })
  @IsString()
  month: string;

  @ApiProperty({
    description: '訂單總額',
    example: 10000,
  })
  @IsNumber()
  @IsPositive()
  orderTotal: number;
}

export class GetMonthlyFeesQueryDto {
  @ApiProperty({
    description: '用戶ID（可選）',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiProperty({
    description: '用戶類型（可選）',
    enum: UserRole,
    required: false,
  })
  @IsOptional()
  @IsEnum(UserRole)
  userType?: UserRole;

  @ApiProperty({
    description: '費用狀態（可選）',
    enum: MonthlyPlatformFeeStatus,
    required: false,
  })
  @IsOptional()
  @IsEnum(MonthlyPlatformFeeStatus)
  status?: MonthlyPlatformFeeStatus;

  @ApiProperty({
    description: '月份（可選）',
    example: '2024-01',
    required: false,
  })
  @IsOptional()
  @IsString()
  month?: string;

  @ApiProperty({
    description: '開始月份（可選）',
    example: '2024-01',
    required: false,
  })
  @IsOptional()
  @IsString()
  startMonth?: string;

  @ApiProperty({
    description: '結束月份（可選）',
    example: '2024-12',
    required: false,
  })
  @IsOptional()
  @IsString()
  endMonth?: string;
}

export class GetActivationFeesQueryDto {
  @ApiProperty({
    description: '用戶ID（可選）',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiProperty({
    description: '用戶類型（可選）',
    enum: UserRole,
    required: false,
  })
  @IsOptional()
  @IsEnum(UserRole)
  userType?: UserRole;

  @ApiProperty({
    description: '費用狀態（可選）',
    enum: ActivationFeeStatus,
    required: false,
  })
  @IsOptional()
  @IsEnum(ActivationFeeStatus)
  status?: ActivationFeeStatus;
}

export class MonthlyFeeResponseDto {
  @ApiProperty({
    description: '費用ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: '用戶ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  userId: string;

  @ApiProperty({
    description: '用戶類型',
    enum: UserRole,
  })
  userType: UserRole;

  @ApiProperty({
    description: '月份',
    example: '2024-01-01T00:00:00.000Z',
  })
  month: Date;

  @ApiProperty({
    description: '營業額',
    example: '10000.00',
  })
  revenueAmount: string;

  @ApiProperty({
    description: '費率',
    example: '0.0035',
  })
  feeRate: string;

  @ApiProperty({
    description: '費用金額',
    example: '500.00',
  })
  feeAmount: string;

  @ApiProperty({
    description: '費用狀態',
    enum: MonthlyPlatformFeeStatus,
  })
  status: MonthlyPlatformFeeStatus;

  @ApiProperty({
    description: '到期日',
    example: '2024-01-15T00:00:00.000Z',
  })
  dueDate: Date;

  @ApiProperty({
    description: '支付時間',
    example: '2024-01-10T10:30:00.000Z',
    required: false,
  })
  paidAt?: Date;

  @ApiProperty({
    description: '創建時間',
    example: '2024-01-01T00:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: '更新時間',
    example: '2024-01-10T10:30:00.000Z',
  })
  updatedAt: Date;

  @ApiProperty({
    description: '用戶信息',
    type: Object,
    required: false,
  })
  user?: any;
}

export class ActivationFeeResponseDto {
  @ApiProperty({
    description: '費用ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: '用戶ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  userId: string;

  @ApiProperty({
    description: '用戶類型',
    enum: UserRole,
  })
  userType: UserRole;

  @ApiProperty({
    description: '費用金額',
    example: '1000.00',
  })
  feeAmount: string;

  @ApiProperty({
    description: '費用狀態',
    enum: ActivationFeeStatus,
  })
  status: ActivationFeeStatus;

  @ApiProperty({
    description: '支付時間',
    example: '2024-01-10T10:30:00.000Z',
    required: false,
  })
  paidAt?: Date;

  @ApiProperty({
    description: '創建時間',
    example: '2024-01-01T00:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: '更新時間',
    example: '2024-01-10T10:30:00.000Z',
  })
  updatedAt: Date;

  @ApiProperty({
    description: '用戶信息',
    type: Object,
    required: false,
  })
  user?: any;
}

export class FeeStatsResponseDto {
  @ApiProperty({
    description: '未支付數量',
    example: 5,
  })
  totalUnpaid: number;

  @ApiProperty({
    description: '已支付數量',
    example: 20,
  })
  totalPaid: number;

  @ApiProperty({
    description: '總金額',
    example: 10000,
  })
  totalAmount: number;

  @ApiProperty({
    description: '總用戶數',
    example: 25,
  })
  totalUsers: number;
}

export class PayFeeResponseDto {
  @ApiProperty({
    description: '支付成功',
    example: true,
  })
  success: boolean;

  @ApiProperty({
    description: '消息',
    example: '費用支付成功',
  })
  message: string;

  @ApiProperty({
    description: '費用詳情',
    type: MonthlyFeeResponseDto,
  })
  fee: MonthlyFeeResponseDto | ActivationFeeResponseDto;
}

export class CheckOverdueResponseDto {
  @ApiProperty({
    description: '檢查完成',
    example: true,
  })
  success: boolean;

  @ApiProperty({
    description: '發現的逾期費用數量',
    example: 3,
  })
  overdueCount: number;

  @ApiProperty({
    description: '消息',
    example: '已檢查並更新逾期費用',
  })
  message: string;
}
