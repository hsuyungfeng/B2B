/**
 * 金融模組常量定義
 */

import { UserRole } from '../../users/entities/user-role.enum';

/**
 * 允許使用預付餘額的用戶角色
 */
export const ALLOWED_PREPAID_USER_TYPES = [UserRole.LEADER, UserRole.SUPPLIER];

/**
 * 金融計算精度
 */
export const FINANCIAL_PRECISION = {
  PRECISION: 12,
  SCALE: 2,
};

/**
 * 帳戶開通費用常量
 */
export const ACTIVATION_FEES = {
  LEADER: '10000.00', // 團購主開通費：NT$10,000
  SUPPLIER: '30000.00', // 供應商開通費：NT$30,000
};

/**
 * 錯誤訊息常量
 */
const ERROR_MESSAGES_BASE = {
  INSUFFICIENT_BALANCE: (available: string, required: string) =>
    `餘額不足。可用餘額: ${available}, 所需金額: ${required}`,
  INVALID_USER_TYPE: (userType: string) =>
    `無效的用戶類型，無法使用預付餘額: ${userType}`,
  CONSUMER_NO_PREPAID: '消費者用戶不需要預付餘額',
  INVALID_AMOUNT: '金額必須為正數',
  AMOUNT_TOO_LARGE: '金額超過可用餘額',
  INVALID_TRANSACTION_AMOUNT: '交易金額必須為有效正數',
  INVALID_CURRENCY_CODE: '貨幣代碼必須為3個大寫字母',
  MISSING_REFERENCE_TYPE: '當提供關聯ID時，必須指定關聯類型',
  MISSING_REFERENCE_ID: '當指定關聯類型時，必須提供關聯ID',
  TRANSACTION_ALREADY_COMPLETED: '交易已完成，無法修改',
  TRANSACTION_FAILED: '交易失敗，無法完成',
  ACTIVATION_FEE_ALREADY_PAID: '帳戶開通費已付款，無法重複付款',
  ACTIVATION_FEE_ALREADY_REFUNDED: '帳戶開通費已退款，無法付款',
  ACTIVATION_FEE_NOT_PAID: '只有已付款的開通費用可以退款',
  INVALID_ACTIVATION_FEE_AMOUNT: (
    userType: string,
    expected: number,
    actual: number,
  ) =>
    `開通費用金額無效。用戶類型 ${userType} 的開通費應為 ${expected.toFixed(2)}，實際為 ${actual.toFixed(2)}`,
  // 月平台費錯誤訊息
  MONTHLY_FEE_ALREADY_PAID: '月平台費已付款，無法重複付款',
  MONTHLY_FEE_ALREADY_WAIVED: '月平台費已豁免，無法付款',
  MONTHLY_FEE_CANNOT_BE_WAIVED: '月平台費已付款，無法豁免',
  MONTHLY_FEE_CANNOT_BE_RESET: '月平台費已付款或已豁免，無法重置',
  INVALID_MONTH_FORMAT: '月份必須是當月的第一天（YYYY-MM-01格式）',
  INVALID_FEE_RATE: (min: number, max: number) =>
    `費率必須在 ${min} 到 ${max} 之間`,
  INVALID_REVENUE_AMOUNT: '營業額不能為負數',
  INVALID_FEE_AMOUNT: '費用金額不能為負數',
  MISSING_WAIVED_REASON: '已豁免狀態必須設置豁免原因',
  MAX_DEDUCTION_ATTEMPTS_REACHED: (maxAttempts: number) =>
    `已達到最大付款嘗試次數（${maxAttempts}次）`,
};

/**
 * 額外錯誤訊息常量
 */
const ADDITIONAL_ERROR_MESSAGES = {
  BALANCE_NOT_FOUND: '餘額記錄不存在',
  MONTHLY_FEE_ALREADY_EXISTS: '該月份的平台費已計算',
  ACTIVATION_FEE_ALREADY_EXISTS: '帳戶開通費已計算',
  FEE_NOT_FOUND: '費用記錄不存在',
  FEE_ALREADY_PAID: '費用已支付',
  INSUFFICIENT_BALANCE_FOR_FEE: '餘額不足，無法支付費用',
  INVALID_USER_TYPE_FOR_FEE: '無效的用戶類型，無法計算費用',
  REVENUE_SUMMARY_ALREADY_EXISTS: '該月份的營業額彙總已計算',
  REVENUE_DETAIL_ALREADY_EXISTS: '該用戶該月份的營業額明細已計算',
  REVENUE_SUMMARY_NOT_FOUND: '營業額彙總記錄不存在',
  INVALID_USER_TYPE_FOR_REVENUE: '無效的用戶類型，無法計算營業額',
};

/**
 * 合併的錯誤訊息常量
 */
export const ERROR_MESSAGES = {
  ...ERROR_MESSAGES_BASE,
  ...ADDITIONAL_ERROR_MESSAGES,
};

/**
 * 餘額狀態閾值
 */
export const BALANCE_THRESHOLDS = {
  SAFETY_BALANCE_DEFAULT: '1000.00',
  ZERO_BALANCE: '0.00',
};

/**
 * 月平台費用常量
 */
export const MONTHLY_PLATFORM_FEE = {
  // 費率範圍
  FEE_RATE: {
    MIN: 0.0035, // 0.35%
    MAX: 0.007, // 0.70%
    DEFAULT: 0.0035, // 預設 0.35%
  },
  // 免收費閾值
  EXEMPTION_THRESHOLD: 1000.0, // 月營業額低於 NT$1,000 免收費
  // 付款嘗試次數限制
  MAX_DEDUCTION_ATTEMPTS: 3,
  // 繳費寬限期（天）
  GRACE_PERIOD_DAYS: 7,
};

/**
 * 費用配置
 */
export const FEE_CONFIG = {
  MONTHLY_FEE_RATES: {
    SUPPLIER: 0.0035, // 0.35%
    LEADER: 0.0035, // 0.35%
  },
  ACTIVATION_FEES: {
    SUPPLIER: 30000, // NT$30,000
    LEADER: 10000, // NT$10,000
  },
};
