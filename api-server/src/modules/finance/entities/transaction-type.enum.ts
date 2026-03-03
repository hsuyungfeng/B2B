/**
 * 交易類型枚舉
 * 定義預繳交易的不同類型
 */
export enum TransactionType {
  /** 充值 */
  DEPOSIT = 'deposit',

  /** 扣費 */
  DEDUCTION = 'deduction',

  /** 退款 */
  REFUND = 'refund',

  /** 調整 */
  ADJUSTMENT = 'adjustment',

  /** 開通費 */
  ACTIVATION_FEE = 'activation_fee',

  /** 平台費 */
  PLATFORM_FEE = 'platform_fee',
}

/**
 * 交易狀態枚舉
 * 定義交易的不同狀態
 */
export enum TransactionStatus {
  /** 待處理 */
  PENDING = 'pending',

  /** 已完成 */
  COMPLETED = 'completed',

  /** 已取消 */
  CANCELLED = 'cancelled',

  /** 失敗 */
  FAILED = 'failed',
}

/**
 * 交易來源枚舉
 * 定義交易的來源
 */
export enum TransactionSource {
  /** 銀行轉帳 */
  BANK_TRANSFER = 'bank_transfer',

  /** 信用卡 */
  CREDIT_CARD = 'credit_card',

  /** 第三方支付 */
  THIRD_PARTY = 'third_party',

  /** 系統自動 */
  SYSTEM = 'system',

  /** 手動操作 */
  MANUAL = 'manual',
}
