# B2BC 專案程式碼審查報告

**審查範圍**: B2BC 專案  
**審查日期**: 2026-03-03  
**審查提交**: `775b3d00634ffb32b940a74f3cd6044526f9f205` → `5d2152c5fd346e7e44ca9f0a0a308a0b786dcd47`  
**審查人員**: AI Code Reviewer  

---

## 📋 審查摘要

本次審查聚焦於以下變更：
- 新增 `@nestjs/schedule` 依賴
- 新增 `BalanceMonitorService` 餘額監控服務
- 新增 `AutoDeductionService` 自動扣費服務
- 前端登入頁面與消費者頁面更新

---

## ✅ 優點

### 1. 財務服務架構
- **事務處理正確**: `AutoDeductionService` 使用 `QueryRunner` 正確實現資料庫事務，確保扣款操作的原子性 (`auto-deduction.service.ts:66-141`)
- **鎖定機制**: 使用 `pessimistic_write` 鎖定餘額記錄，防止並發扣款問題 (`auto-deduction.service.ts:74`)
- **常量集中管理**: 財務相關配置 (`MONTHLY_PLATFORM_FEE`, `BALANCE_THRESHOLDS`) 統一放在 `finance.constants.ts` 中管理

### 2. 錯誤處理
- **完善的錯誤捕获**: 使用 try-catch 區塊正確處理異常 (`auto-deduction.service.ts:60-62`, `balance-monitor.service.ts:42-44`)
- **重試機制**: 實現扣款失敗重試邏輯，最大嘗試次數由常量控制 (`MONTHLY_PLATFORM_FEE.MAX_DEDUCTION_ATTEMPTS`)
- **餘額不足處理**: 餘額不足時門的有專處理邏輯並發送通知 (`auto-deduction.service.ts:144-165`)

### 3. 通知集成
- **用戶通知**: 扣款成功/失敗都會發送通知，提升用戶體驗 (`auto-deduction.service.ts:119-124`, `balance-monitor.service.ts:53-58`)

### 4. 前端設計
- **現代化 UI**: LoginPage 使用現代化視覺設計，包含漸層、動畫、玻璃效果
- **響應式設計**: ConsumerPage 使用 Ant Design Grid 系統實現響應式布局

---

## 🔴 嚴重問題 (Critical)

### 1. [金融服務] 金額精度處理問題

**位置**: `api-server/src/modules/finance/services/auto-deduction.service.ts:82-91`

**問題描述**:
```typescript
const feeAmount = parseFloat(fee.feeAmount);
const availableBalance = parseFloat(balance.availableBalance);
// ...
balance.availableBalance = (availableBalance - feeAmount).toFixed(2);
```

使用 `parseFloat` + `toFixed(2)` 處理金額會導致浮點數精度問題，可能造成金額計算錯誤。

**建議**:
```typescript
import { Decimal } from 'decimal.js';

// 使用 Decimal.js 進行精確計算
const feeAmount = new Decimal(fee.feeAmount);
const availableBalance = new Decimal(balance.availableBalance);
const newBalance = availableBalance.minus(feeAmount);
balance.availableBalance = newBalance.toFixed(2);
```

**嚴重性**: 高 - 可能導致財務金額計算錯誤

---

### 2. [金融服務] 缺少餘額變動的預扣邏輯

**位置**: `api-server/src/modules/finance/services/auto-deduction.service.ts:91-93`

**問題描述**:
扣款時只更新 `availableBalance`，但 `currentBalance` 未同步更新，導致可用餘額與總餘額不一致。

**建議**:
```typescript
balance.currentBalance = (parseFloat(balance.currentBalance) - feeAmount).toFixed(2);
balance.availableBalance = (availableBalance - feeAmount).toFixed(2);
```

---

### 3. [金融服務] 交易記錄的餘額計算錯誤

**位置**: `api-server/src/modules/finance/services/auto-deduction.service.ts:105-107`

**問題描述**:
```typescript
balanceBefore: balance.currentBalance,
balanceAfter: (parseFloat(balance.currentBalance) - feeAmount).toFixed(2),
```

在更新 `balance` 之前就計算了 `balanceAfter`，但此時 `balance.currentBalance` 尚未被更新，導致記錄的餘額不正確。

**建議**: 
```typescript
const newBalance = (parseFloat(balance.currentBalance) - feeAmount).toFixed(2);
await queryRunner.manager.save(balance);

const transaction = this.transactionRepository.create({
  // ...
  balanceBefore: balance.currentBalance,  // 原本的餘額
  balanceAfter: newBalance,  // 扣款後的餘額
});
```

---

## 🟠 重要問題 (Important)

### 4. [排程服務] 缺少分頁處理

**位置**: `api-server/src/modules/finance/services/balance-monitor.service.ts:24-26`

**問題描述**:
```typescript
const allBalances = await this.balanceRepository.find({
  relations: ['user'],
});
```

當用戶數量龐大時，一次性載入所有餘額會導致記憶體溢位和效能問題。

**建議**:
```typescript
// 使用分頁或游標方式處理
const PAGE_SIZE = 100;
let page = 0;
let hasMore = true;

while (hasMore) {
  const balances = await this.balanceRepository.find({
    relations: ['user'],
    skip: page * PAGE_SIZE,
    take: PAGE_SIZE,
  });
  
  for (const balance of balances) {
    // 處理每個餘額
  }
  
  hasMore = balances.length === PAGE_SIZE;
  page++;
}
```

---

### 5. [金融服務] 缺少交易日誌審計追蹤

**位置**: `auto-deduction.service.ts`, `balance-monitor.service.ts`

**問題描述**:
金融操作缺乏完整的審計日誌，特別是自動扣款這類敏感操作。

**建議**:
- 記錄操作者資訊（系統自動扣款應記錄為 SYSTEM）
- 記錄操作時間、IP 位址（如適用）
- 考慮使用專門的審計日誌表

---

### 6. [金融服務] cron 表達式缺少時區設定

**位置**: `api-server/src/modules/finance/services/auto-deduction.service.ts:37`

**問題描述**:
```typescript
@Cron('0 0 2 * *') // 每月2日00:00
```

未指定時區，可能導致執行時間與預期不符（伺服器時區可能與台灣時區不同）。

**建議**:
```typescript
@Cron('0 0 2 * *', {
  timeZone: 'Asia/Taipei',
})
```

---

### 7. [金融服務] 缺少冪等性保護

**位置**: `api-server/src/modules/finance/services/auto-deduction.service.ts:55-57`

**問題描述**:
```typescript
for (const fee of pendingFees) {
  await this.processSingleDeduction(fee);
}
```

如果處理過程中斷，可能導致部分扣款成功、部分失敗，且重啟後可能重複扣款。

**建議**:
- 在扣款前檢查該月份是否已處理
- 使用分散式鎖防止重複執行
- 記錄每次執行的 job ID

---

## 🟡 輕微問題 (Minor)

### 8. [類型安全] 返回類型可以更具體

**位置**: `api-server/src/modules/finance/services/balance-monitor.service.ts:63-70`

**問題描述**:
```typescript
async getBalanceAlerts(): Promise<
  Array<{
    userId: string;
    balance: number;
    threshold: number;
    status: string;
  }>
>
```

`status` 應該是 union type 而非 string。

**建議**:
```typescript
type BalanceAlertStatus = 'WARNING' | 'CRITICAL';

async getBalanceAlerts(): Promise<
  Array<{
    userId: string;
    balance: number;
    threshold: number;
    status: BalanceAlertStatus;
  }>
>
```

---

### 9. [程式碼品質] 未使用的 import

**位置**: `api-server/src/modules/finance/services/balance-monitor.service.ts:4`

**問題描述**:
```typescript
import { Cron, CronExpression } from '@nestjs/schedule';
```

`CronExpression` 被導入但未使用（只使用了 `Cron` 裝飾器）。

---

### 10. [前端] 圖片 URL 語法錯誤

**位置**: `admin-web/src/pages/consumer/ConsumerPage.tsx:142`

**問題描述**:
```typescript
image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w-400&h=300&fit=crop',
```

URL 中的 `w-400` 應為 `w=400`。

---

### 11. [前端] 重複的產品數據

**位置**: `admin-web/src/pages/consumer/ConsumerPage.tsx:80-236`, `282-341`

**問題描述**:
產品數據是靜態定義的 mock 數據，無法從 API 獲取真實數據。這在實際項目中應該從後端 API 獲取。

---

### 12. [前端] 缺少動畫 keyframes 定義

**位置**: `admin-web/src/pages/common/LoginPage.tsx:51`, `admin-web/src/pages/consumer/ConsumerPage.tsx:364`, `374`, `430`

**問題描述**:
使用了 `animation: 'float'` 和 `animation: 'pulse'`，但未定義這些 keyframes。

---

## 📊 總結

| 類別 | 數量 |
|------|------|
| 嚴重問題 (Critical) | 3 |
| 重要問題 (Important) | 4 |
| 輕微問題 (Minor) | 5 |

### 優先處理建議

1. **立即處理**: 金額精度問題（使用 Decimal.js）
2. **盡快處理**: 
   - 餘額一致性（currentBalance 更新）
   - 交易記錄準確性
   - 排程服務分頁處理
3. **後續優化**: 
   - 審計日誌
   - 冪等性保護
   - 時區設定

---

*本報告由 AI Code Reviewer 生成*
