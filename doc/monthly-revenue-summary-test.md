# MonthlyRevenueSummary 實體測試文檔

## 實體概述
`MonthlyRevenueSummary` 實體用於彙總每個用戶的月營業額，作為計算月平台費的基礎數據。

## 主要功能測試

### 1. 基本創建測試
```typescript
// 創建月營業額彙總
const summary = MonthlyRevenueSummary.create(
  'user-uuid-123',
  UserRole.LEADER,
  new Date('2026-03-01'),
  0.0035 // 費率 0.35%
);

console.log(summary.getSummary());
// 輸出: [leader] 2026-03 月營業額彙總 - 總營業額: 0.00, 計入月費: 0.00, 計算費用: 0.00, 狀態: pending
```

### 2. 添加營業額測試
```typescript
// 添加計入月費的營業額
summary.addRevenue(5000, true, 'b2b');
summary.addRevenue(3000, true, 'b2c');

console.log(`總營業額: ${summary.getTotalRevenueValue()}`); // 8000
console.log(`計入月費營業額: ${summary.getIncludedRevenueValue()}`); // 8000
console.log(`B2B訂單數: ${summary.b2bOrderCount}`); // 1
console.log(`B2C訂單數: ${summary.b2cOrderCount}`); // 1
console.log(`計算費用: ${summary.getCalculatedFeeValue()}`); // 28.00 (8000 * 0.0035)
```

### 3. 豁免測試
```typescript
// 創建低營業額彙總（低於 NT$1,000）
const lowRevenueSummary = MonthlyRevenueSummary.create(
  'user-uuid-456',
  UserRole.SUPPLIER,
  new Date('2026-03-01'),
  0.0035
);

lowRevenueSummary.addRevenue(800, true, 'b2b');

console.log(`是否免收費: ${lowRevenueSummary.isExempted}`); // true
console.log(`豁免原因: ${lowRevenueSummary.exemptionReason}`); // 月營業額低於 NT$1,000.00，免收費
console.log(`計算費用: ${lowRevenueSummary.getCalculatedFeeValue()}`); // 0.00
```

### 4. 排除營業額測試
```typescript
// 添加排除的營業額
summary.addRevenue(2000, false, 'b2b');

console.log(`總營業額: ${summary.getTotalRevenueValue()}`); // 10000
console.log(`計入月費營業額: ${summary.getIncludedRevenueValue()}`); // 8000
console.log(`排除營業額: ${summary.getExcludedRevenueValue()}`); // 2000
console.log(`計算費用: ${summary.getCalculatedFeeValue()}`); // 28.00 (只計算計入月費的營業額)
```

### 5. 扣除營業額測試
```typescript
// 扣除營業額（退款）
summary.deductRevenue(1000, true, 'b2c');

console.log(`計入月費營業額: ${summary.getIncludedRevenueValue()}`); // 7000
console.log(`B2C訂單數: ${summary.b2cOrderCount}`); // 0
console.log(`計算費用: ${summary.getCalculatedFeeValue()}`); // 24.50 (7000 * 0.0035)
```

### 6. 狀態管理測試
```typescript
// 標記為已定案
summary.markAsFinalized();

console.log(`狀態: ${summary.status}`); // finalized
console.log(`是否已定案: ${summary.isFinalized()}`); // true

// 嘗試修改已定案的彙總
try {
  summary.addRevenue(1000, true, 'b2b');
} catch (error) {
  console.log(`錯誤: ${error.message}`); // 已定案的月營業額彙總不能修改
}
```

### 7. 從個別營業額明細創建測試
```typescript
const revenueDetails = [
  { revenueAmount: 5000, isIncluded: true, orderType: 'b2b' as const },
  { revenueAmount: 3000, isIncluded: true, orderType: 'b2c' as const },
  { revenueAmount: 2000, isIncluded: false, orderType: 'b2b' as const },
];

const summaryFromDetails = MonthlyRevenueSummary.createFromRevenueDetails(
  'user-uuid-789',
  UserRole.SUPPLIER,
  new Date('2026-03-01'),
  revenueDetails,
  0.0040 // 費率 0.40%
);

console.log(summaryFromDetails.getSummary());
// 輸出: [supplier] 2026-03 月營業額彙總 - 總營業額: 10000.00, 計入月費: 8000.00, 計算費用: 32.00, 狀態: calculated
```

## 業務規則驗證

### 規則1: 每個用戶每個月只有一筆彙總記錄
- 通過 `@Unique(['userId', 'month'])` 裝飾器實現

### 規則2: 總營業額 = 計入月費的營業額 + 排除的營業額
- 在 `validateRevenueAmounts()` 方法中驗證

### 規則3: 月營業額低於 NT$1,000 免收費
- 在 `calculateFeeAmount()` 和 `updateExemptionStatus()` 方法中實現

### 規則4: 費率範圍：0.35%-0.70%（預設 0.35%）
- 在 `validateFeeRate()` 方法中驗證
- 使用 `MONTHLY_PLATFORM_FEE.FEE_RATE` 常量

## 與現有系統的集成

### 與 MonthlyPlatformFee 實體的關係
`MonthlyRevenueSummary` 提供計算月平台費的基礎數據：
- `includedRevenue` → `revenueAmount`
- `calculatedFee` → `feeAmount`
- `feeRate` → `feeRate`

### 與 IndividualRevenueDetail 實體的關係
`MonthlyRevenueSummary` 從 `IndividualRevenueDetail` 彙總數據：
- 個別營業額明細 → 月營業額彙總
- 支持增量更新和扣除

## 使用場景

### 場景1: 每月營業額彙總
```typescript
// 每月1日執行
async function calculateMonthlyRevenueSummary(userId: string, month: Date) {
  // 1. 從 IndividualRevenueDetail 獲取當月營業額明細
  const revenueDetails = await getRevenueDetailsForMonth(userId, month);
  
  // 2. 創建或更新月營業額彙總
  const summary = MonthlyRevenueSummary.createFromRevenueDetails(
    userId,
    UserRole.LEADER,
    month,
    revenueDetails
  );
  
  // 3. 標記為已定案
  summary.markAsFinalized();
  
  // 4. 創建對應的 MonthlyPlatformFee
  const monthlyFee = MonthlyPlatformFee.create(
    userId,
    UserRole.LEADER,
    month,
    summary.getIncludedRevenueValue(),
    summary.getFeeRateValue(),
    calculateDueDate(month)
  );
  
  return { summary, monthlyFee };
}
```

### 場景2: 實時營業額更新
```typescript
// 訂單完成時更新
async function updateRevenueOnOrderCompletion(order: Order) {
  // 1. 創建 IndividualRevenueDetail
  const detail = createIndividualRevenueDetail(order);
  
  // 2. 更新對應的 MonthlyRevenueSummary
  const summary = await getOrCreateMonthlyRevenueSummary(
    detail.userId,
    detail.userType,
    getMonthStart(detail.revenueDate)
  );
  
  summary.addRevenue(
    parseFloat(detail.revenueAmount),
    detail.isIncluded,
    detail.orderType
  );
  
  await saveSummary(summary);
}
```

### 場景3: 退款處理
```typescript
// 處理退款時更新
async function updateRevenueOnRefund(refund: Refund) {
  // 1. 找到對應的 IndividualRevenueDetail
  const detail = await findRevenueDetailByOrder(refund.orderId);
  
  // 2. 更新對應的 MonthlyRevenueSummary
  const summary = await getMonthlyRevenueSummary(
    detail.userId,
    getMonthStart(detail.revenueDate)
  );
  
  summary.deductRevenue(
    refund.amount,
    detail.isIncluded,
    detail.orderType
  );
  
  await saveSummary(summary);
}
```

## 錯誤處理

### 常見錯誤
1. **用戶類型無效**: 只有團購主和供應商需要計算月營業額彙總
2. **月份格式錯誤**: 必須是當月的第一天（YYYY-MM-01格式）
3. **營業額不一致**: 總營業額必須等於計入月費的營業額 + 排除的營業額
4. **費率超出範圍**: 必須在 0.0035 到 0.0070 之間
5. **修改已定案彙總**: 已定案的月營業額彙總不能修改

### 錯誤恢復
- 使用 `calculationVersion` 追蹤計算版本
- 通過 `lastCalculationDate` 記錄最後計算時間
- 支持狀態回滾（從 `FINALIZED` 到 `ADJUSTED`）

## 性能考慮

### 索引優化
- `@Index('idx_user_id', ['userId'])` - 用戶查詢
- `@Index('idx_month', ['month'])` - 月份查詢
- `@Index('idx_user_type', ['userType'])` - 用戶類型查詢
- `@Index('idx_status', ['status'])` - 狀態查詢

### 批量操作
- 使用 `createFromRevenueDetails()` 批量處理
- 支持增量更新，避免全量重新計算

## 監控與日誌

### 關鍵指標
1. 月營業額彙總數量
2. 平均計算時間
3. 錯誤率
4. 狀態分佈（pending/calculated/finalized/adjusted）

### 日誌記錄
- 使用 `getSummary()` 方法生成摘要日誌
- 記錄計算版本和時間戳
- 追蹤營業額變更歷史