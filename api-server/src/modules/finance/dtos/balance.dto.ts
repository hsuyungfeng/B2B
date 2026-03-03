import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNumber,
  IsOptional,
  IsPositive,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class TopupBalanceDto {
  @ApiProperty({
    description: '充值金額',
    example: '1000.00',
  })
  @IsString()
  amount: string;

  @ApiProperty({
    description: '關聯ID（可選）',
    example: 'payment_123456',
    required: false,
  })
  @IsOptional()
  @IsString()
  referenceId?: string;

  @ApiProperty({
    description: '充值描述（可選）',
    example: '銀行轉帳充值',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;
}

export class DeductBalanceDto {
  @ApiProperty({
    description: '扣除金額',
    example: '500.00',
  })
  @IsString()
  amount: string;

  @ApiProperty({
    description: '關聯ID（可選）',
    example: 'order_123456',
    required: false,
  })
  @IsOptional()
  @IsString()
  referenceId?: string;

  @ApiProperty({
    description: '關聯類型（可選）',
    example: 'ORDER',
    required: false,
  })
  @IsOptional()
  @IsString()
  referenceType?: string;

  @ApiProperty({
    description: '扣款描述（可選）',
    example: '訂單支付扣款',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateSafetyBalanceDto {
  @ApiProperty({
    description: '安全餘額金額',
    example: '1000.00',
  })
  @IsString()
  safetyBalance: string;
}

export class CheckBalanceSufficiencyDto {
  @ApiProperty({
    description: '需要檢查的金額',
    example: '500.00',
  })
  @IsString()
  amount: string;
}

export class GetTransactionsQueryDto {
  @ApiProperty({
    description: '交易類型（可選）',
    enum: ['TOPUP', 'DEDUCTION'],
    required: false,
  })
  @IsOptional()
  @IsString()
  transactionType?: string;

  @ApiProperty({
    description: '開始日期（可選）',
    example: '2024-01-01',
    required: false,
  })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiProperty({
    description: '結束日期（可選）',
    example: '2024-12-31',
    required: false,
  })
  @IsOptional()
  @IsString()
  endDate?: string;

  @ApiProperty({
    description: '每頁顯示數量（可選）',
    example: 10,
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number;

  @ApiProperty({
    description: '偏移量（可選）',
    example: 0,
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  offset?: number;
}

export class BalanceResponseDto {
  @ApiProperty({
    description: '餘額ID',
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
    enum: ['SUPPLIER', 'LEADER'],
  })
  userType: string;

  @ApiProperty({
    description: '當前餘額',
    example: '1500.00',
  })
  currentBalance: string;

  @ApiProperty({
    description: '可用餘額',
    example: '500.00',
  })
  availableBalance: string;

  @ApiProperty({
    description: '安全餘額',
    example: '1000.00',
  })
  safetyBalance: string;

  @ApiProperty({
    description: '餘額狀態',
    enum: ['NORMAL', 'LOW', 'INSUFFICIENT'],
  })
  balanceStatus: string;

  @ApiProperty({
    description: '最後充值時間',
    example: '2024-01-15T10:30:00.000Z',
    required: false,
  })
  lastTopupAt?: Date;

  @ApiProperty({
    description: '最後扣款時間',
    example: '2024-01-20T14:45:00.000Z',
    required: false,
  })
  lastDeductionAt?: Date;

  @ApiProperty({
    description: '創建時間',
    example: '2024-01-01T00:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: '更新時間',
    example: '2024-01-20T14:45:00.000Z',
  })
  updatedAt: Date;
}

export class BalanceSummaryResponseDto {
  @ApiProperty({
    description: '當前餘額',
    example: '1500.00',
  })
  currentBalance: string;

  @ApiProperty({
    description: '可用餘額',
    example: '500.00',
  })
  availableBalance: string;

  @ApiProperty({
    description: '安全餘額',
    example: '1000.00',
  })
  safetyBalance: string;

  @ApiProperty({
    description: '餘額狀態',
    enum: ['NORMAL', 'LOW', 'INSUFFICIENT'],
  })
  balanceStatus: string;

  @ApiProperty({
    description: '最後充值時間',
    example: '2024-01-15T10:30:00.000Z',
    required: false,
  })
  lastTopupAt?: Date;

  @ApiProperty({
    description: '最後扣款時間',
    example: '2024-01-20T14:45:00.000Z',
    required: false,
  })
  lastDeductionAt?: Date;

  @ApiProperty({
    description: '是否需要充值',
    example: false,
  })
  needsRecharge: boolean;
}

export class TransactionResponseDto {
  @ApiProperty({
    description: '交易ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: '用戶ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  userId: string;

  @ApiProperty({
    description: '交易類型',
    enum: ['TOPUP', 'DEDUCTION'],
  })
  transactionType: string;

  @ApiProperty({
    description: '交易金額',
    example: '500.00',
  })
  amount: string;

  @ApiProperty({
    description: '交易前餘額',
    example: '1000.00',
  })
  balanceBefore: string;

  @ApiProperty({
    description: '交易後餘額',
    example: '1500.00',
  })
  balanceAfter: string;

  @ApiProperty({
    description: '交易日期',
    example: '2024-01-15T10:30:00.000Z',
  })
  transactionDate: Date;

  @ApiProperty({
    description: '關聯ID',
    example: 'order_123456',
    required: false,
  })
  referenceId?: string;

  @ApiProperty({
    description: '關聯類型',
    example: 'ORDER',
    required: false,
  })
  referenceType?: string;

  @ApiProperty({
    description: '交易描述',
    example: '訂單支付扣款',
    required: false,
  })
  description?: string;

  @ApiProperty({
    description: '創建時間',
    example: '2024-01-15T10:30:00.000Z',
  })
  createdAt: Date;
}

export class TransactionsResponseDto {
  @ApiProperty({
    description: '交易記錄列表',
    type: [TransactionResponseDto],
  })
  transactions: TransactionResponseDto[];

  @ApiProperty({
    description: '總記錄數',
    example: 100,
  })
  total: number;
}

export class BalanceSufficiencyResponseDto {
  @ApiProperty({
    description: '是否足夠',
    example: true,
  })
  isSufficient: boolean;

  @ApiProperty({
    description: '消息',
    example: '餘額充足',
  })
  message: string;
}
