# 月平台費實體測試文檔

## 實體概述
`MonthlyPlatformFee` 實體用於記錄用戶的月平台費用，支持從預繳餘額自動扣除和手動付款兩種方式。

## 主要功能

### 1. 基本欄位
- `id`: UUID 主鍵
- `userId`: 用戶ID（外鍵關聯到 users 表）
- `userType`: 用戶類型（UserRole 枚舉，僅限 LEADER/SUPPLIER）
- `month`: 費用月份（Date，格式 YYYY-MM-01）
- `revenueAmount`: 當月營業額（decimal）
- `feeRate`: 費率（decimal，範圍 0.0035-0.0070）
- `feeAmount`: 計算出的費用（decimal）
- `status`: 狀態（MonthlyPlatformFeeStatus 枚舉）
- `paymentMethod`: 付款方式（MonthlyFeePaymentMethod 枚舉）
- `transactionId`: 交易ID（外鍵關聯到 prepaid_transactions 表）
- `paidAt`: 付款時間
- `waivedReason`: 豁免原因
- `deductionAttempts`: 付款嘗試次數
- `lastDeductionAttempt`: 最後付款嘗試時間
- `dueDate`: 繳費截止日期
- `createdAt`: 創建時間
- `updatedAt`: 更新時間

### 2. 狀態枚舉
```typescript
export enum MonthlyPlatformFeeStatus {
  PENDING = 'pending',        // 待處理
  PROCESSING = 'processing',  // 處理中
  PAID = 'paid',              // 已付款
  WAIVED = 'waived',          // 已豁免
  FAILED = 'failed',          // 付款失敗
  INSUFFICIENT_BALANCE = 'insufficient_balance', // 餘額不足
}
```

### 3. 付款方式枚舉
```typescript
export enum MonthlyFeePaymentMethod {
  AUTO_DEDUCTION = 'auto_deduction',  // 自動扣除
  MANUAL_PAYMENT = 'manual_payment',  // 手動付款
}
```

## 業務規則

### 1. 費率規則
- 費率範圍：0.35% 到 0.70%（0.0035 到 0.0070）
- 預設費率：0.35%（0.0035）

### 2. 免收費規則
- 月營業額低於 NT$1,000 免收費
- 自動標記為 WAIVED 狀態

### 3. 付款規則
- 最大付款嘗試次數：3次
- 支持自動扣除（從預繳餘額）和手動付款
- 繳費寬限期：7天

### 4. 狀態轉換規則
- PENDING → PROCESSING → PAID/FAILED/INSUFFICIENT_BALANCE
- PENDING → WAIVED（需提供豁免原因）
- 已付款（PAID）或已豁免（WAIVED）的費用不能修改狀態

## 主要方法

### 1. 驗證方法
- `validateUserType()`: 驗證用戶類型
- `validateMonth()`: 驗證月份格式
- `validateRevenueAmount()`: 驗證營業額
- `validateFeeRate()`: 驗證費率範圍
- `validateFeeAmount()`: 驗證費用金額計算
- `validateStatusTransitions()`: 驗證狀態轉換

### 2. 計算方法
- `calculateFeeAmount()`: 計算平台費用
- `isExemptedByRevenue()`: 檢查是否免收費
- `isOverdue()`: 檢查是否已過期

### 3. 狀態管理方法
- `markAsProcessing()`: 標記為處理中
- `markAsPaid()`: 標記為已付款
- `markAsWaived()`: 標記為已豁免
- `markAsFailed()`: 標記為付款失敗
- `markAsInsufficientBalance()`: 標記為餘額不足
- `resetToPending()`: 重置為待處理狀態

### 4. 檢查方法
- `isPaid()`: 檢查是否已付款
- `isWaived()`: 檢查是否已豁免
- `isPending()`: 檢查是否待處理
- `isProcessing()`: 檢查是否處理中
- `isFailed()`: 檢查是否付款失敗
- `isInsufficientBalance()`: 檢查是否餘額不足
- `isAutoDeduction()`: 檢查是否使用自動扣除
- `isManualPayment()`: 檢查是否使用手動付款

### 5. 工廠方法
- `static create()`: 創建新的月平台費記錄

## 使用示例

### 創建月平台費記錄
```typescript
// 創建 2025-03 月的平台費記錄
const month = new Date('2025-03-01');
const dueDate = new Date('2025-03-10');
const revenueAmount = 50000; // NT$50,000
const feeRate = 0.0035; // 0.35%

const monthlyFee = MonthlyPlatformFee.create(
  'user-uuid-123',
  UserRole.LEADER,
  month,
  revenueAmount,
  feeRate,
  dueDate
);

// 計算費用：50,000 × 0.0035 = 175
console.log(monthlyFee.getFeeAmountValue()); // 175.00
console.log(monthlyFee.status); // PENDING
```

### 處理付款流程
```typescript
// 標記為處理中（自動扣除）
monthlyFee.markAsProcessing(MonthlyFeePaymentMethod.AUTO_DEDUCTION);

// 付款成功後標記為已付款
monthlyFee.markAsPaid('transaction-uuid-456');

// 或者付款失敗
monthlyFee.markAsFailed('銀行系統錯誤');

// 或者豁免費用
monthlyFee.markAsWaived('特殊優惠活動');
```

### 檢查狀態
```typescript
if (monthlyFee.isPaid()) {
  console.log('費用已付款');
} else if (monthlyFee.isOverdue()) {
  console.log('費用已過期');
}

if (monthlyFee.isExemptedByRevenue()) {
  console.log('免收費（營業額低於 NT$1,000）');
}
```

## 數據庫索引
- `idx_user_id`: 用戶ID索引
- `idx_month`: 月份索引
- `idx_status`: 狀態索引

## 關聯關係
- 與 `User` 實體的 ManyToOne 關聯
- 與 `PrepaidTransaction` 實體的 ManyToOne 關聯（可選）

## 錯誤處理
實體包含完整的錯誤處理機制，所有業務規則違反都會拋出明確的錯誤訊息。

## 測試要點
1. 驗證所有欄位的數據類型
2. 測試費率範圍驗證
3. 測試免收費閾值邏輯
4. 測試狀態轉換規則
5. 測試付款嘗試次數限制
6. 測試過期檢查邏輯
7. 測試工廠方法創建記錄