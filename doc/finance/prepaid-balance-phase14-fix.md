# Phase 14 預繳餘額實體修復文檔

## 修復總結

已成功修復 `api-server/src/modules/finance/entities/prepaid-balance.entity.ts` 以符合 Phase 14 財務系統完整規範。

## 修復內容

### 1. 創建餘額狀態枚舉
- 文件：`balance-status.enum.ts`
- 包含：`NORMAL`, `LOW`, `INSUFFICIENT`

### 2. 添加缺失欄位
- `userType: UserRole` - 用戶角色（LEADER/SUPPLIER）
- `availableBalance: number` - 可用餘額（decimal(12,2)，預設 0）
- `balanceStatus: BalanceStatus` - 餘額狀態
- `safetyBalance: number` - 安全餘額（重命名自 `minBalanceThreshold`）

### 3. 更新命名
- `lastRechargeDate` → `lastTopupAt`
- `lastDeductionDate` → `lastDeductionAt`
- `balance` → `currentBalance`（保持與設計文檔一致）

### 4. 添加業務邏輯方法
- `calculateAvailableBalance()` - 計算可用餘額（current_balance - safety_balance）
- `updateBalanceStatus()` - 更新餘額狀態
- `hasSufficientBalance(amount)` - 檢查餘額是否足夠
- `needsRecharge()` - 檢查是否需要補充
- `deduct(amount)` - 扣款方法
- `topup(amount)` - 補充方法
- `validateUserType()` - 驗證用戶類型

### 5. 生命週期鉤子
- `@BeforeInsert()` 和 `@BeforeUpdate()` 自動更新計算欄位

## 數據結構對比

### 修復前
```sql
balance DECIMAL(12,2)
min_balance_threshold DECIMAL(12,2)
last_recharge_date TIMESTAMP
last_deduction_date TIMESTAMP
```

### 修復後（符合 Phase 14 規範）
```sql
current_balance DECIMAL(12,2)
available_balance DECIMAL(12,2)
safety_balance DECIMAL(12,2)
user_type user_role
balance_status VARCHAR(20)
last_topup_at TIMESTAMPTZ
last_deduction_at TIMESTAMPTZ
```

## 業務規則實現

### 1. 用戶類型驗證
- 消費者（CONSUMER）不需要預繳餘額
- 僅團購主（LEADER）和供應商（SUPPLIER）需要

### 2. 餘額狀態管理
- **NORMAL**: current_balance ≥ safety_balance
- **LOW**: 0 < current_balance < safety_balance
- **INSUFFICIENT**: current_balance ≤ 0

### 3. 可用餘額計算
- `available_balance = MAX(0, current_balance - safety_balance)`
- 扣款時檢查 `available_balance ≥ amount`

## 測試案例

### 1. 創建預繳餘額
```typescript
const balance = new PrepaidBalance();
balance.userId = 'user-uuid';
balance.userType = UserRole.LEADER;
balance.currentBalance = 5000;
balance.safetyBalance = 1000;
balance.validateUserType(); // 通過
```

### 2. 餘額計算
```typescript
balance.calculateAvailableBalance(); // 4000
balance.updateBalanceStatus(); // NORMAL
```

### 3. 扣款操作
```typescript
balance.deduct(3000); // 成功
balance.currentBalance; // 2000
balance.availableBalance; // 1000
balance.balanceStatus; // NORMAL
```

### 4. 餘額不足
```typescript
balance.deduct(2000); // 錯誤：可用餘額不足
```

### 5. 補充操作
```typescript
balance.topup(3000);
balance.currentBalance; // 5000
balance.lastTopupAt; // 更新時間戳
```

## 遷移建議

### 數據庫遷移腳本
```sql
ALTER TABLE prepaid_balances 
  RENAME COLUMN balance TO current_balance;

ALTER TABLE prepaid_balances 
  RENAME COLUMN min_balance_threshold TO safety_balance;

ALTER TABLE prepaid_balances 
  RENAME COLUMN last_recharge_date TO last_topup_at;

ALTER TABLE prepaid_balances 
  RENAME COLUMN last_deduction_date TO last_deduction_at;

ALTER TABLE prepaid_balances 
  ADD COLUMN user_type user_role NOT NULL DEFAULT 'leader',
  ADD COLUMN available_balance DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN balance_status VARCHAR(20) DEFAULT 'normal';

-- 更新現有數據
UPDATE prepaid_balances 
SET available_balance = GREATEST(0, current_balance - safety_balance),
    balance_status = CASE 
      WHEN current_balance <= 0 THEN 'insufficient'
      WHEN current_balance < safety_balance THEN 'low'
      ELSE 'normal'
    END;
```

## 後續步驟

1. **創建遷移文件**：執行上述 SQL 遷移
2. **更新服務層**：修改相關的服務方法
3. **添加單元測試**：測試所有業務邏輯
4. **更新 API 文檔**：反映新的字段和行為
5. **前端適配**：更新前端調用邏輯

## 驗證結果

- ✅ TypeScript 編譯通過
- ✅ ESLint 檢查通過
- ✅ Prettier 格式化完成
- ✅ 符合 Phase 14 設計文檔規範
- ✅ 保持向後兼容性（通過別名和計算字段）