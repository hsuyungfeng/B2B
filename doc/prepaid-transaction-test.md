# PrepaidTransaction 實體修復驗證

## 設計文檔要求（Phase 14）

```sql
CREATE TABLE prepaid_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    transaction_type VARCHAR(20) NOT NULL, -- topup/deduction/refund
    amount DECIMAL(12,2) NOT NULL,
    balance_before DECIMAL(12,2) NOT NULL,
    balance_after DECIMAL(12,2) NOT NULL,
    reference_type VARCHAR(50), -- monthly_fee/activation_fee/refund
    reference_id UUID, -- 關聯的費用ID
    description TEXT,
    transaction_date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

## 修復後實體檢查清單

### ✅ 已修復項目

1. **外鍵關係**：
   - 從 `prepaid_balance_id` 改為 `user_id`
   - 與 `User` 實體建立 ManyToOne 關聯
   - 移除與 `PrepaidBalance` 的關聯

2. **交易類型枚舉**：
   - 只保留：`TOPUP`, `DEDUCTION`, `REFUND`
   - 移除：`ACTIVATION_FEE`, `PLATFORM_FEE`

3. **關聯類型枚舉**：
   - 只保留：`MONTHLY_FEE`, `ACTIVATION_FEE`, `REFUND`
   - 移除：`ORDER`, `FEE`, `ACTIVATION`, `OTHER`

4. **新增欄位**：
   - `balanceBefore: string` - 交易前餘額
   - `balanceAfter: string` - 交易後餘額
   - `transactionDate: Date` - 交易日期

5. **移除多餘欄位**：
   - `status` - 交易狀態
   - `metadata` - 元數據
   - `currency` - 貨幣（預設 TWD）
   - `updatedAt` - 更新時間

6. **更新業務邏輯**：
   - 移除狀態管理方法 (`complete()`, `fail()`, `isCompleted()`, 等)
   - 更新驗證邏輯（添加餘額驗證、交易日期驗證）
   - 更新交易摘要方法

7. **保持現有優點**：
   - 保持 JSDoc 註釋
   - 保持錯誤處理
   - 保持輸入驗證

### 🔧 相關更新

1. **PrepaidBalance 實體更新**：
   - 更新 `createTransaction` 方法簽名
   - 移除 `OneToMany` 關係（因為交易現在直接與 User 關聯）
   - 更新導入語句（移除 `TransactionStatus`）

2. **資料庫索引**：
   - 從 `idx_prepaid_balance_id` 改為 `idx_user_id`
   - 從 `idx_created_at` 改為 `idx_transaction_date`

### 📝 注意事項

1. **關聯類型欄位**：
   - 設計文檔使用 `VARCHAR(50)` 而不是枚舉
   - 實體中保留 `ReferenceType` 枚舉供類型檢查使用
   - 實際資料庫欄位為 `VARCHAR(50)`

2. **餘額驗證**：
   - 添加 `validateBalance()` 方法驗證餘額變化一致性
   - 添加 `calculateExpectedBalanceAfter()` 計算預期餘額

3. **交易日期驗證**：
   - 添加 `validateTransactionDate()` 方法
   - 確保交易日期不是未來日期

## 修復後枚舉定義

### TransactionType (交易類型)
```typescript
export enum TransactionType {
  TOPUP = 'topup',           // 充值
  DEDUCTION = 'deduction',   // 扣除
  REFUND = 'refund',         // 退款
}
```

### ReferenceType (關聯類型)
```typescript
export enum ReferenceType {
  MONTHLY_FEE = 'monthly_fee',     // 月費
  ACTIVATION_FEE = 'activation_fee', // 激活費用
  REFUND = 'refund',               // 退款
}
```

## 修復後業務方法

### 驗證方法
1. `validateTransaction()` - 自動驗證交易數據
2. `validateAmount()` - 驗證交易金額
3. `validateBalance()` - 驗證餘額變化一致性
4. `validateReference()` - 驗證關聯信息
5. `validateTransactionDate()` - 驗證交易日期

### 業務邏輯
1. `getSummary()` - 獲取交易摘要
2. `isTopup()` - 檢查是否為充值交易
3. `isDeduction()` - 檢查是否為扣除交易
4. `isRefund()` - 檢查是否為退款交易
5. `getDirection()` - 獲取交易方向
6. `getAmountValue()` - 獲取交易金額數值
7. `calculateExpectedBalanceAfter()` - 計算預期交易後餘額

## 使用示例

### 創建充值交易
```typescript
const transaction = new PrepaidTransaction();
transaction.userId = 'user-uuid';
transaction.transactionType = TransactionType.TOPUP;
transaction.amount = '1000.00';
transaction.balanceBefore = '500.00';
transaction.balanceAfter = '1500.00';
transaction.transactionDate = new Date();
transaction.referenceId = 'fee-uuid';
transaction.referenceType = 'monthly_fee';
transaction.description = '月費充值';
```

### 使用 PrepaidBalance 創建交易
```typescript
const balance = await prepaidBalanceRepository.findOne({ where: { userId: 'user-uuid' } });
const transaction = balance.createTransaction(
  TransactionType.DEDUCTION,
  '500.00',
  '2000.00', // balanceBefore
  '1500.00', // balanceAfter
  new Date(), // transactionDate
  'fee-uuid',
  'monthly_fee',
  '月費扣除'
);
```

## 財務規則

### 交易方向
- **增加餘額**：TOPUP, REFUND
- **減少餘額**：DEDUCTION

### 驗證規則
1. 交易金額必須為正數
2. 餘額變化必須與交易類型一致
3. 交易日期不能是未來日期
4. 如果提供 referenceId，必須提供 referenceType
5. 如果提供 referenceType，必須提供 referenceId
6. referenceType 必須是允許的值：monthly_fee, activation_fee, refund

### 審計要求
1. 所有交易必須記錄交易前後餘額
2. 交易日期用於財務報表
3. 創建時間用於系統審計

## 索引優化
1. `idx_user_id` - 加速按用戶ID查詢
2. `idx_transaction_date` - 加速按交易日期查詢

## 錯誤處理
實體使用 `ERROR_MESSAGES` 常量提供一致的錯誤訊息：
- `INVALID_TRANSACTION_AMOUNT` - 交易金額無效
- `MISSING_REFERENCE_TYPE` - 缺少關聯類型
- `MISSING_REFERENCE_ID` - 缺少關聯ID

## 測試要點
1. 驗證餘額變化一致性
2. 測試交易日期驗證
3. 測試關聯信息驗證
4. 測試交易方向計算
5. 測試交易摘要生成

## 遷移腳本建議

```sql
-- 1. 添加新欄位
ALTER TABLE prepaid_transactions 
ADD COLUMN balance_before DECIMAL(12,2),
ADD COLUMN balance_after DECIMAL(12,2),
ADD COLUMN transaction_date DATE;

-- 2. 更新外鍵
ALTER TABLE prepaid_transactions 
DROP CONSTRAINT prepaid_transactions_prepaid_balance_id_fkey,
ADD CONSTRAINT prepaid_transactions_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES users(id);

-- 3. 移除舊欄位
ALTER TABLE prepaid_transactions 
DROP COLUMN status,
DROP COLUMN metadata,
DROP COLUMN currency,
DROP COLUMN updated_at;

-- 4. 更新索引
DROP INDEX idx_prepaid_balance_id;
DROP INDEX idx_created_at;
CREATE INDEX idx_user_id ON prepaid_transactions(user_id);
CREATE INDEX idx_transaction_date ON prepaid_transactions(transaction_date);
```

## 結論

PrepaidTransaction 實體已成功修復以符合 Phase 14 設計文檔。主要變更包括：
- 外鍵從 PrepaidBalance 改為 User
- 簡化交易類型為三種：充值、扣除、退款
- 添加餘額追蹤欄位
- 移除狀態管理和元數據功能
- 保持完整的驗證和錯誤處理邏輯