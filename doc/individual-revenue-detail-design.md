# IndividualRevenueDetail 實體設計文檔

## 概述

`IndividualRevenueDetail` 實體用於記錄每個用戶的個別營業額明細，作為計算月平台費的基礎數據。根據 Phase 14 財務系統需求，此實體記錄每個訂單對每個用戶的營業額貢獻。

## 業務規則

1. **唯一性規則**：每個訂單對每個用戶只計算一次營業額
2. **歸屬規則**：營業額歸屬雙方都計入（供應商和團購主）
3. **計算基礎**：用於計算月平台費的基礎數據
4. **免收費規則**：月營業額低於 NT$1,000 免收費

## 實體結構

### 基本欄位

| 欄位名稱 | 類型 | 說明 | 約束 |
|---------|------|------|------|
| id | UUID | 主鍵 | PRIMARY KEY |
| userId | UUID | 用戶ID | FOREIGN KEY (users.id) |
| userType | UserRole | 用戶類型 | LEADER/SUPPLIER |
| orderId | UUID | 訂單ID | NOT NULL |
| orderType | OrderType | 訂單類型 | B2B/B2C |
| revenueAmount | DECIMAL(12,2) | 營業額金額 | NOT NULL, > 0 |
| revenueDate | DATE | 營業額日期 | NOT NULL |
| calculatedFeeRate | DECIMAL(5,4) | 計算費率 | 0.0035-0.0070 |
| calculatedFeeAmount | DECIMAL(12,2) | 計算費用 | ≥ 0 |
| isIncludedInMonthlyFee | BOOLEAN | 是否計入月費 | DEFAULT TRUE |
| createdAt | TIMESTAMPTZ | 創建時間 | DEFAULT NOW() |
| updatedAt | TIMESTAMPTZ | 更新時間 | DEFAULT NOW() |

### 枚舉定義

#### OrderType
```typescript
export enum OrderType {
  B2B = 'b2b',
  B2C = 'b2c',
}
```

#### UserRole (已存在)
```typescript
export enum UserRole {
  SUPER_ADMIN = 'super_admin',
  SUPPLIER = 'supplier',
  LEADER = 'leader',
  CONSUMER = 'consumer',
}
```

### 索引和約束

1. **唯一約束**：`@Unique(['orderId', 'userId'])` - 確保每個訂單對每個用戶只計算一次
2. **索引**：
   - `idx_user_id` - 加速按用戶查詢
   - `idx_revenue_date` - 加速按日期查詢
   - `idx_order_id` - 加速按訂單查詢
   - `idx_user_type` - 加速按用戶類型查詢

## 業務方法

### 驗證方法
- `validateUserType()` - 驗證用戶類型（只允許 LEADER/SUPPLIER）
- `validateOrderType()` - 驗證訂單類型
- `validateRevenueAmount()` - 驗證營業額為正數
- `validateRevenueDate()` - 驗證營業額日期不是未來日期
- `validateCalculatedFeeRate()` - 驗證費率在有效範圍內
- `validateCalculatedFeeAmount()` - 驗證費用金額一致性

### 計算方法
- `calculateFeeAmount()` - 根據營業額和費率計算平台費用
- `setFeeRate(feeRate)` - 設置費率並重新計算費用
- `updateCalculatedFeeAmount()` - 更新計算費用

### 狀態檢查方法
- `isExemptedByRevenue()` - 檢查是否免收費（營業額 < NT$1,000）
- `hasCalculatedFee()` - 檢查是否已計算費用
- `isIncludedInMonthlyFeeCalculation()` - 檢查是否計入月費
- `excludeFromMonthlyFee()` - 排除於月費計算
- `includeInMonthlyFee()` - 包含於月費計算

### 工廠方法
- `create()` - 通用創建方法
- `createForSupplier()` - 創建供應商營業額明細
- `createForLeader()` - 創建團購主營業額明細
- `createForB2BOrder()` - 創建B2B訂單營業額明細
- `createForB2COrder()` - 創建B2C訂單營業額明細

## 與 MonthlyPlatformFee 的關係

`IndividualRevenueDetail` 是 `MonthlyPlatformFee` 的基礎數據來源：

1. **數據聚合**：月平台費根據當月所有營業額明細計算
2. **費率繼承**：使用相同的費率範圍（0.35% - 0.70%）
3. **免收費規則**：使用相同的免收費閾值（NT$1,000）
4. **狀態同步**：營業額明細的排除狀態影響月費計算

## 使用示例

### 創建營業額明細
```typescript
// 創建供應商營業額明細
const supplierDetail = IndividualRevenueDetail.createForSupplier(
  'supplier-uuid-123',
  'order-uuid-456',
  OrderType.B2B,
  5000.00,
  new Date('2025-01-15'),
  0.0035
);

// 創建團購主營業額明細（同一訂單）
const leaderDetail = IndividualRevenueDetail.createForLeader(
  'leader-uuid-789',
  'order-uuid-456', // 同一訂單ID
  OrderType.B2B,
  5000.00, // 同一營業額
  new Date('2025-01-15'),
  0.0035
);
```

### 計算月平台費
```typescript
// 獲取當月所有營業額明細
const monthlyDetails = await individualRevenueDetailRepository.find({
  where: {
    userId: 'user-uuid-123',
    revenueDate: Between(
      new Date('2025-01-01'),
      new Date('2025-01-31')
    ),
    isIncludedInMonthlyFee: true,
  },
});

// 計算總營業額
const totalRevenue = monthlyDetails.reduce(
  (sum, detail) => sum + detail.getRevenueAmountValue(),
  0
);

// 計算總費用
const totalFee = monthlyDetails.reduce(
  (sum, detail) => sum + (detail.getCalculatedFeeAmountValue() || 0),
  0
);
```

## 數據庫遷移腳本

```sql
-- 個別營業額明細表（用於計算月平台費）
CREATE TABLE individual_revenue_details (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    user_type user_role NOT NULL, -- LEADER/SUPPLIER
    order_id UUID NOT NULL, -- 關聯的訂單ID
    order_type VARCHAR(20) NOT NULL, -- b2b/b2c
    revenue_amount DECIMAL(12,2) NOT NULL, -- 營業額金額
    revenue_date DATE NOT NULL, -- 營業額日期
    calculated_fee_rate DECIMAL(5,4), -- 計算費率
    calculated_fee_amount DECIMAL(12,2), -- 計算費用
    is_included_in_monthly_fee BOOLEAN DEFAULT TRUE, -- 是否計入月費
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    INDEX idx_user_id (user_id),
    INDEX idx_revenue_date (revenue_date),
    INDEX idx_order_id (order_id),
    INDEX idx_user_type (user_type),
    UNIQUE(order_id, user_id) -- 每個訂單對每個用戶只計算一次
);
```

## 測試要點

1. **唯一性測試**：驗證同一訂單對同一用戶不能重複創建
2. **計算正確性測試**：驗證費用計算公式正確性
3. **免收費測試**：驗證低營業額免收費規則
4. **排除測試**：驗證排除於月費計算的功能
5. **驗證測試**：驗證所有驗證規則的正確性

## 注意事項

1. **併發安全**：創建營業額明細時需注意唯一約束
2. **數據一致性**：修改營業額明細時需同步更新相關月平台費
3. **審計追蹤**：所有營業額明細變更應有審計記錄
4. **性能考慮**：大量數據查詢時需使用適當索引