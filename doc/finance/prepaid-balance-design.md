# 預繳餘額實體設計文檔

## 概述
PrepaidBalance 實體用於管理團購主和供應商的預繳餘額系統，支援平台費自動扣款和餘額不足通知功能。

## 實體結構

### 資料表：`prepaid_balances`

| 欄位名稱 | 類型 | 說明 | 約束 |
|---------|------|------|------|
| id | UUID | 主鍵 | PRIMARY KEY |
| user_id | UUID | 用戶ID | FOREIGN KEY, UNIQUE, INDEX |
| balance | DECIMAL(12,2) | 預繳餘額 | DEFAULT 0 |
| currency | VARCHAR(3) | 貨幣 | DEFAULT 'TWD' |
| min_balance_threshold | DECIMAL(12,2) | 最低餘額門檻 | DEFAULT 1000 |
| last_recharge_date | TIMESTAMP | 最後補充日期 | NULLABLE |
| last_deduction_date | TIMESTAMP | 最後扣費日期 | NULLABLE |
| created_at | TIMESTAMP | 創建時間 | AUTO |
| updated_at | TIMESTAMP | 更新時間 | AUTO |

## 關聯關係
- **ManyToOne**: `PrepaidBalance` → `User`
- 外鍵約束：`ON DELETE CASCADE`
- 唯一索引：每個用戶只能有一個預繳餘額記錄

## 財務規則

### 1. 使用者類型規則
- **消費者 (CONSUMER)**: 免費使用，不需要預繳餘額
- **團購主 (LEADER)**: 需要預繳餘額
- **供應商 (SUPPLIER)**: 需要預繳餘額

### 2. 餘額管理規則
- 初始餘額：NT$0
- 最低餘額門檻：NT$1,000
- 當餘額低於門檻時，系統發送通知要求補充
- 平台費從預繳餘額中自動扣除

### 3. 貨幣規則
- 預設貨幣：新台幣 (TWD)
- 支援未來擴展其他貨幣

## 業務邏輯

### 餘額檢查
```typescript
// 檢查餘額是否足夠
function hasSufficientBalance(amount: number): boolean {
  return balance >= amount;
}

// 檢查是否需要補充餘額
function needsRecharge(): boolean {
  return balance < minBalanceThreshold;
}
```

### 扣款流程
1. 驗證用戶角色（必須是 LEADER 或 SUPPLIER）
2. 檢查餘額是否足夠
3. 執行扣款：`balance -= amount`
4. 更新 `lastDeductionDate`
5. 記錄交易日誌

### 補充流程
1. 接收付款確認
2. 增加餘額：`balance += amount`
3. 更新 `lastRechargeDate`
4. 發送補充成功通知

## 索引設計
1. `user_id` 唯一索引：快速查找用戶的預繳餘額
2. 外鍵索引：維護關聯完整性

## 安全考慮
- 餘額操作需要審計日誌
- 扣款前需要雙重驗證
- 支援交易回滾機制

## 擴展性
- 支援多貨幣轉換
- 可配置的最低餘額門檻
- 餘額凍結/解凍功能
- 歷史餘額查詢

## 測試案例
1. 創建團購主預繳餘額記錄
2. 測試餘額補充功能
3. 測試平台費自動扣款
4. 測試餘額不足通知
5. 測試消費者不需要預繳餘額的邏輯