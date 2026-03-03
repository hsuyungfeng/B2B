# Phase 14: 營運優化與功能增強設計文檔

## 概述
**日期**: 2026-03-01  
**版本**: 1.0.0  
**狀態**: 設計完成，準備實施  
**目標**: 增強 B2BC 平台營運功能，提升用戶體驗與安全性

## 目錄
1. [管理流程改善](#1-管理流程改善)
2. [註冊資料完善](#2-註冊資料完善)
3. [財務與收費系統](#3-財務與收費系統)
4. [即時下單與撤銷機制](#4-即時下單與撤銷機制)
5. [商品展示與集購進度](#5-商品展示與集購進度)
6. [商品截止時間優化](#6-商品截止時間優化)
7. [訊息與通知系統](#7-訊息與通知系統)
8. [技術架構調整](#8-技術架構調整)
9. [實施計劃](#9-實施計劃)

---

## 1. 管理流程改善

### 1.1 關係模型設計
```
供應商 ──多對多── 團購主 ──1對多── 消費者
    │               │               │
    └─ 無地區限制   └─ 5公里限制    └─ 可加入多個團購主
```

### 1.2 數據結構
```sql
-- 供應商-團購主關係表（多對多）
CREATE TABLE supplier_leader_relationships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID NOT NULL REFERENCES users(id),
    leader_id UUID NOT NULL REFERENCES users(id),
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(supplier_id, leader_id)
);

-- 團購主-消費者關係表（1對多）
CREATE TABLE leader_consumer_relationships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    leader_id UUID NOT NULL REFERENCES users(id),
    consumer_id UUID NOT NULL REFERENCES users(id),
    status VARCHAR(20) DEFAULT 'active',
    distance_km DECIMAL(5,2), -- 實際距離
    requires_approval BOOLEAN DEFAULT FALSE, -- 是否需要審核
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(leader_id, consumer_id)
);

-- 特殊商品申請表
CREATE TABLE special_product_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES b2c_products(id),
    consumer_id UUID NOT NULL REFERENCES users(id),
    leader_id UUID NOT NULL REFERENCES users(id),
    status VARCHAR(20) DEFAULT 'pending',
    application_reason TEXT,
    leader_response TEXT,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 1.3 業務規則
1. **供應商-團購主**：無地區限制，自由建立合作關係
2. **團購主-消費者**：5公里服務範圍限制
3. **消費者**：可加入多個5公里內的團購主
4. **高價特殊物件**：需要申請審核才能加入特定團購主

---

## 2. 註冊資料完善

### 2.1 分級驗證系統
| 驗證等級 | 所需資料 | 權限 | 開通費用 |
|----------|----------|------|----------|
| Level 1 | 郵箱 + APP註冊 | 基本瀏覽、小額交易 | 免費 |
| Level 2 | + 真實姓名 + 身份證字號 | 提高交易限額、參與高價商品 | 免費 |
| Level 3 (團購主) | + 銀行帳戶資訊 | 團購主功能 | NT$10,000 |
| Level 3 (供應商) | + 統一編號 + 公司資訊 | 供應商功能 | NT$30,000 |

### 2.1 分級驗證系統
| 驗證等級 | 所需資料 | 權限 |
|----------|----------|------|
| Level 1 | 郵箱 + APP註冊 | 基本瀏覽、小額交易 |
| Level 2 | + 真實姓名 + 身份證字號 | 提高交易限額、參與高價商品 |
| Level 3 | + 統一編號 + 公司資訊 | 供應商功能、大額交易 |

### 2.2 數據結構
```sql
-- 用戶基本驗證表
CREATE TABLE user_basic_verification (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    email VARCHAR(255) UNIQUE NOT NULL,
    email_verified BOOLEAN DEFAULT FALSE,
    email_verified_at TIMESTAMPTZ,
    app_registered BOOLEAN DEFAULT FALSE,
    app_device_id VARCHAR(100),
    verification_level INT DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 進階驗證表（選填）
CREATE TABLE user_advanced_verification (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    real_name VARCHAR(100),
    id_number VARCHAR(20),
    tax_id VARCHAR(20),
    company_name VARCHAR(255),
    verified_by_admin BOOLEAN DEFAULT FALSE,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 驗證記錄表
CREATE TABLE verification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    verification_type VARCHAR(50),
    verification_method VARCHAR(50),
    status VARCHAR(20),
    verification_code VARCHAR(10),
    expires_at TIMESTAMPTZ,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 2.3 交易限額控制
- **Level 1**: 單筆 ≤ $1,000，每日 ≤ $5,000
- **Level 2**: 單筆 ≤ $10,000，每日 ≤ $50,000
- **Level 3**: 單筆 ≤ $100,000，每日 ≤ $500,000

---

## 3. 財務與收費系統

### 3.1 收費政策
| 用戶類型 | 開通費用 | 平台費率 | 豁免條件 |
|----------|----------|----------|----------|
| 消費者 | 免費 | 0% | 無 |
| 團購主 | NT$10,000 | 營業額 × 0.35% (可調至0.7%) | 月營業額 < NT$1,000 |
| 供應商 | NT$30,000 | 營業額 × 0.35% (可調至0.7%) | 月營業額 < NT$1,000 |

### 3.2 個別營業額標準計算

#### 3.2.1 營業額定義
**團購主營業額** = 透過該團購主成交的所有 B2C 訂單總金額
**供應商營業額** = 透過該供應商成交的所有 B2B 訂單總金額

#### 3.2.2 計算公式
```
個別營業額 = Σ(訂單金額) - Σ(退款金額)

平台費用計算：
if 個別營業額 ≤ 1,000:
    平台費用 = 0 (豁免)
else:
    平台費用 = (個別營業額 - 1,000) × 費率
```

#### 3.2.3 計算範例
**團購主A (費率 0.35%)：**
- 1月營業額：NT$50,000
- 計算：($50,000 - $1,000) × 0.0035 = $171.50
- 應繳平台費：NT$172 (四捨五入)

**供應商B (費率 0.35%)：**
- 1月營業額：NT$800
- 計算：$800 ≤ $1,000
- 應繳平台費：NT$0 (豁免)

**團購主C (費率 0.50%)：**
- 1月營業額：NT$200,000  
- 計算：($200,000 - $1,000) × 0.0050 = $995.00
- 應繳平台費：NT$995

#### 3.2.4 計算規則
1. **個別計算**：每個團購主/供應商獨立計算營業額
2. **訂單歸屬**：
   - B2C訂單：歸屬團購主 + 供應商（雙方都計算營業額）
   - B2B訂單：歸屬供應商 + 團購主（雙方都計算營業額）
3. **退款處理**：退款從當月營業額扣除
4. **跨月訂單**：以訂單成立月份為準
5. **小數處理**：四捨五入至整數元

#### 3.2.5 數據驗證
```sql
-- 團購主月營業額計算視圖
CREATE VIEW leader_monthly_revenue AS
SELECT 
    l.user_id,
    DATE_TRUNC('month', o.created_at) AS period,
    SUM(o.total_amount) AS total_revenue,
    COUNT(o.id) AS order_count
FROM b2c_orders o
JOIN leader_profiles l ON o.leader_id = l.user_id
WHERE o.status NOT IN ('cancelled', 'refunded')
GROUP BY l.user_id, DATE_TRUNC('month', o.created_at);

-- 供應商月營業額計算視圖  
CREATE VIEW supplier_monthly_revenue AS
SELECT 
    s.user_id,
    DATE_TRUNC('month', o.created_at) AS period,
    SUM(o.final_price * o.quantity) AS total_revenue,
    COUNT(o.id) AS order_count
FROM b2b_orders o
JOIN supplier_profiles s ON o.supplier_id = s.user_id
WHERE o.status NOT IN ('cancelled', 'refunded')
GROUP BY s.user_id, DATE_TRUNC('month', o.created_at);
```

### 3.3 預繳餘額系統

#### 3.3.1 預繳機制
```
用戶預繳金額 → 存入平台餘額 → 每月自動扣費 → 餘額不足時通知補充
```

#### 3.3.2 預繳流程
1. **開通帳號時預繳**：
   - 團購主：NT$10,000（開通費）
   - 供應商：NT$30,000（開通費）
   - 預繳金額存入平台餘額帳戶

2. **每月自動扣費**：
   - 次月1日：計算平台費用
   - 次月2日：自動從餘額扣除
   - 扣除成功：發送扣費通知
   - 餘額不足：發送補充通知

3. **餘額管理**：
   - **安全餘額**：NT$1,000（最低保留金額）
   - **補充門檻**：餘額 < NT$1,000 時通知
   - **暫停門檻**：餘額 ≤ NT$0 時暫停功能

#### 3.3.3 結算週期
- **營業期間**: 每月1日至月底
- **計算時間**: 次月1日 00:00
- **扣費時間**: 次月2日 09:00
- **補充期限**: 收到通知後7天內
- **逾期處理**: 餘額≤0時暫停功能

### 3.4 數據結構
```sql
-- 預繳餘額帳戶
CREATE TABLE prepaid_balances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    user_type user_role NOT NULL,
    current_balance DECIMAL(12,2) NOT NULL DEFAULT 0,
    available_balance DECIMAL(12,2) NOT NULL DEFAULT 0, -- 可用餘額（扣除安全餘額）
    safety_balance DECIMAL(12,2) NOT NULL DEFAULT 1000, -- 安全餘額
    last_topup_at TIMESTAMPTZ,
    last_deduction_at TIMESTAMPTZ,
    balance_status VARCHAR(20) DEFAULT 'normal', -- normal/low/insufficient
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

-- 預繳交易記錄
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

-- 開通費用記錄（從預繳餘額扣除）
CREATE TABLE account_activation_fees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    user_type user_role NOT NULL,
    fee_amount DECIMAL(12,2) NOT NULL,
    payment_method VARCHAR(20) DEFAULT 'prepaid', -- prepaid/bank_transfer
    payment_status VARCHAR(20) DEFAULT 'pending',
    paid_from_balance BOOLEAN DEFAULT FALSE,
    balance_deduction_id UUID REFERENCES prepaid_transactions(id),
    paid_at TIMESTAMPTZ,
    transaction_id VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 月結平台費用
CREATE TABLE monthly_platform_fees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    user_type user_role NOT NULL,
    period VARCHAR(7) NOT NULL, -- YYYY-MM
    monthly_revenue DECIMAL(12,2) NOT NULL DEFAULT 0,
    fee_rate DECIMAL(5,4) NOT NULL DEFAULT 0.0035, -- 0.35%
    calculated_fee DECIMAL(12,2) NOT NULL,
    exempted BOOLEAN DEFAULT FALSE,
    final_fee DECIMAL(12,2) NOT NULL,
    payment_method VARCHAR(20) DEFAULT 'auto_deduction', -- auto_deduction/manual_payment
    payment_status VARCHAR(20) DEFAULT 'pending', -- pending/processing/paid/failed/insufficient_balance
    deducted_from_balance BOOLEAN DEFAULT FALSE,
    balance_deduction_id UUID REFERENCES prepaid_transactions(id),
    deduction_attempts INT DEFAULT 0,
    last_deduction_attempt TIMESTAMPTZ,
    due_date DATE NOT NULL,
    paid_at TIMESTAMPTZ,
    transaction_id VARCHAR(100),
    low_balance_notified BOOLEAN DEFAULT FALSE, -- 餘額不足是否已通知
    invoice_sent_at TIMESTAMPTZ,
    invoice_confirmed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, period)
);

-- 營業額記錄
CREATE TABLE monthly_revenue_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    user_type user_role NOT NULL,
    period VARCHAR(7) NOT NULL,
    b2b_revenue DECIMAL(12,2) DEFAULT 0,
    b2c_revenue DECIMAL(12,2) DEFAULT 0,
    total_revenue DECIMAL(12,2) NOT NULL,
    order_count INT DEFAULT 0,
    calculated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, period)
);
```

### 3.5 自動扣費與餘額監控流程

#### 3.5.1 每月自動扣費流程
```
每月1日 00:00 → 計算平台費用
         ↓
每月1日 09:00 → 檢查預繳餘額
         ↓
         ├─ 餘額充足 → 自動扣費 → 發送扣費成功通知
         ↓
         └─ 餘額不足 → 發送補充通知 → 等待用戶補充
         ↓
每月2日 09:00 → 再次嘗試扣費（如餘額已補充）
         ↓
每月5日 23:59 → 最終扣費嘗試
         ↓
餘額仍不足 → 暫停帳號功能
```

#### 3.5.2 餘額監控規則
| 餘額狀態 | 條件 | 系統行動 |
|----------|------|----------|
| **正常** | 餘額 ≥ NT$2,000 | 無特別行動 |
| **偏低** | NT$1,000 ≤ 餘額 < NT$2,000 | 發送溫馨提醒 |
| **不足** | NT$0 < 餘額 < NT$1,000 | 發送緊急補充通知 |
| **枯竭** | 餘額 ≤ NT$0 | 暫停帳號功能 |

#### 3.5.3 補充通知機制
```typescript
// 餘額監控服務
@Injectable()
export class BalanceMonitorService {
  async checkAndNotifyLowBalance(userId: string) {
    const balance = await this.balanceService.getBalance(userId);
    const user = await this.userService.getUser(userId);
    
    if (balance.current_balance < 1000 && balance.balance_status !== 'low') {
      // 更新餘額狀態
      await this.balanceService.updateBalanceStatus(userId, 'low');
      
      // 發送補充通知
      await this.notificationService.sendBalanceAlert({
        userId,
        userType: user.role,
        currentBalance: balance.current_balance,
        requiredAmount: 2000 - balance.current_balance, // 建議補充至2000
        alertLevel: 'urgent',
        message: `您的預繳餘額僅剩 NT$${balance.current_balance}，請立即補充`
      });
      
      // 標記相關費用記錄
      await this.feeService.markLowBalanceNotified(userId);
    }
  }
  
  async processMonthlyDeductions(period: string) {
    // 取得所有需要扣費的用戶
    const fees = await this.feeService.getPendingFees(period);
    
    for (const fee of fees) {
      try {
        // 檢查餘額
        const balance = await this.balanceService.getBalance(fee.user_id);
        
        if (balance.available_balance >= fee.final_fee) {
          // 自動扣費
          await this.balanceService.deductFromBalance({
            userId: fee.user_id,
            amount: fee.final_fee,
            referenceType: 'monthly_fee',
            referenceId: fee.id,
            description: `${period} 平台費用`
          });
          
          // 更新費用狀態
          await this.feeService.markAsPaid(fee.id, 'auto_deduction');
          
          // 發送扣費成功通知
          await this.notificationService.sendDeductionSuccess({
            userId: fee.user_id,
            amount: fee.final_fee,
            period,
            remainingBalance: balance.current_balance - fee.final_fee
          });
        } else {
          // 餘額不足
          await this.feeService.markInsufficientBalance(fee.id);
          
          // 發送補充通知
          await this.notificationService.sendInsufficientBalance({
            userId: fee.user_id,
            requiredAmount: fee.final_fee,
            currentBalance: balance.current_balance,
            period,
            dueDate: fee.due_date
          });
        }
      } catch (error) {
        // 記錄扣費失敗
        await this.feeService.recordDeductionFailure(fee.id, error.message);
      }
    }
  }
}
```

#### 3.5.4 用戶補充流程
```
用戶收到補充通知 → 點擊通知進入APP
         ↓
APP顯示補充頁面 → 選擇補充金額
         ↓
生成銀行轉帳資訊 → 用戶進行轉帳
         ↓
用戶上傳轉帳證明 → 系統人工確認
         ↓
確認入賬 → 更新預繳餘額
         ↓
自動重試扣費 → 完成當月費用
```

### 3.6 費率調整機制
- **預設費率**: 0.35% (千分之3.5)
- **調整範圍**: 0.35% ~ 0.70% (千分之3.5~7)
- **調整權限**: 總管理員
- **生效時間**: 次月結算週期
- **通知要求**: 調整前30天通知用戶

---

## 4. 即時下單與撤銷機制

### 3.1 無購物車直接下單流程
```
瀏覽商品 → 點擊立即購買 → 選擇數量 → 確認下單 → 訂單創建
```

### 3.2 1小時撤銷機制
| 時間範圍 | 撤銷方式 | 審核需求 |
|----------|----------|----------|
| 0-60分鐘 | 自行取消 | 無需審核 |
| >60分鐘 | 申請取消 | 需要審核 |

### 3.3 數據結構擴展
```sql
-- 訂單表擴展
ALTER TABLE b2c_orders ADD COLUMN cancel_status VARCHAR(20) DEFAULT 'none';
ALTER TABLE b2c_orders ADD COLUMN cancel_requested_at TIMESTAMPTZ;
ALTER TABLE b2c_orders ADD COLUMN cancelled_at TIMESTAMPTZ;
ALTER TABLE b2c_orders ADD COLUMN cancel_reason TEXT;
ALTER TABLE b2c_orders ADD COLUMN price_locked BOOLEAN DEFAULT FALSE;
ALTER TABLE b2c_orders ADD COLUMN price_lock_expires TIMESTAMPTZ;

-- 價格鎖定記錄
CREATE TABLE price_lock_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES b2b_products(id),
    order_id UUID REFERENCES b2c_orders(id),
    quantity INT NOT NULL,
    locked_price DECIMAL(12,2) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 3.4 價格鎖定流程
1. 用戶下單時，系統鎖定當前價格5分鐘
2. 5分鐘內完成付款，價格保持不變
3. 超過5分鐘價格失效，需要重新確認

---

## 5. 商品展示與集購進度

### 4.1 商品放大Modal設計
```
┌─────────────────────────────────────┐
│ 關閉按鈕 ×                          │
├─────────────────────────────────────┤
│ [商品大圖區] 圖片輪播 + 放大        │
├─────────────────────────────────────┤
│ [商品資訊區] 名稱、描述、規格       │
├─────────────────────────────────────┤
│ [集購進度區]                        │
│ • 當前數量：XXX (即時更新)          │
│ • ████████░░░░ 75% 進度條         │
│ • 門檻價長方圖                      │
├─────────────────────────────────────┤
│ [立即購買區]                        │
│ • 數量選擇：▽ 5 ▽                  │
│ • 當前價格：$450 (即時更新)         │
│ • [立即購買] 按鈕                   │
│ • 提示：1小時內可免費取消           │
└─────────────────────────────────────┘
```

### 4.2 即時數據更新
- **WebSocket 連接**：建立即時數據通道
- **輪詢備用**：每10秒更新一次
- **數據一致性**：下單時鎖定當前價格

### 4.3 長方圖設計
- **X軸**：數量門檻（0, 10, 50, 100...）
- **Y軸**：價格（$）
- **長條高度**：對應價格
- **顏色漸變**：數量越多價格越低（綠色漸變）
- **當前位置標記**：紅色指示線

---

## 6. 商品截止時間優化

### 5.1 雙重截止機制
1. **時間截止**：供應商設定截止天數（預設7天）
2. **數量截止**：達到目標數量立即截止

### 5.2 數據結構
```sql
-- 商品表擴展
ALTER TABLE b2b_products ADD COLUMN duration_days INT DEFAULT 7;
ALTER TABLE b2b_products ADD COLUMN target_quantity INT;
ALTER TABLE b2b_products ADD COLUMN max_capacity INT;
ALTER TABLE b2b_products ADD COLUMN auto_close BOOLEAN DEFAULT TRUE;
ALTER TABLE b2b_products ADD COLUMN actual_end_time TIMESTAMPTZ;

-- 商品截止記錄
CREATE TABLE product_close_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES b2b_products(id),
    close_type VARCHAR(20) NOT NULL,
    close_reason TEXT,
    total_ordered_at_close INT NOT NULL,
    closed_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 5.3 自動截止邏輯
```typescript
// 檢查截止條件
function checkCloseConditions(product, currentQuantity) {
  // 達到目標數量
  if (product.target_quantity && currentQuantity >= product.target_quantity) {
    return true;
  }
  
  // 達到最大容量
  if (product.max_capacity && currentQuantity >= product.max_capacity) {
    return true;
  }
  
  return false;
}
```

### 5.4 狀態標籤系統
- `進行中`（綠色）：正常進行
- `即將截止`（橙色）：剩餘24小時內
- `已截止`（灰色）：時間到期
- `已達標`（藍色）：達到目標數量

---

## 7. 訊息與通知系統

### 7.1 直屬上下級訊息系統
```
供應商 ── 可傳訊給 → 所有合作的團購主
團購主 ── 可傳訊給 → 1. 供應商（上級）
                    2. 消費者（下級）
消費者 ── 可傳訊給 → 團購主（上級）
```

### 7.2 訊息類型
| 類型 | 發送者 | 接收者 | 用途 | 緊急程度 |
|------|--------|--------|------|----------|
| 餘額補充通知 | 系統 | 團購主/供應商 | 餘額不足NT$1,000 | 🔴 緊急 |
| 扣費成功通知 | 系統 | 團購主/供應商 | 自動扣費成功 | 🟢 一般 |
| 扣費失敗通知 | 系統 | 團購主/供應商 | 餘額不足扣費失敗 | 🟠 重要 |
| 轉帳單通知 | 系統 | 團購主/供應商 | 每月費用明細 | 🟢 一般 |
| 入賬確認通知 | 系統 | 團購主/供應商 | 確認預繳款入賬 | 🟢 一般 |
| 業務溝通訊息 | 供應商 | 團購主 | 商品、訂單溝通 | 🟡 業務 |
| 客服訊息 | 團購主 | 消費者 | 取貨、訂單問題 | 🟡 業務 |
| 申請通知 | 消費者 | 團購主 | 加入申請、特殊商品 | 🟡 業務 |

### 7.3 數據結構
```sql
-- 直屬關係訊息表
CREATE TABLE direct_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id UUID NOT NULL REFERENCES users(id),
    sender_type user_role NOT NULL,
    receiver_id UUID NOT NULL REFERENCES users(id),
    receiver_type user_role NOT NULL,
    message_type VARCHAR(50) NOT NULL, -- transfer_notice/payment_confirm/business/customer_service/application
    title VARCHAR(200),
    content TEXT NOT NULL,
    attachment_url VARCHAR(500), -- 轉帳證明等附件
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMPTZ,
    requires_action BOOLEAN DEFAULT FALSE, -- 是否需要行動（如確認轉帳）
    action_taken BOOLEAN DEFAULT FALSE,
    action_taken_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 轉帳通知模板
CREATE TABLE transfer_notice_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    notice_type VARCHAR(50) NOT NULL, -- monthly_fee/activation_fee
    title_template VARCHAR(200) NOT NULL,
    content_template TEXT NOT NULL,
    attachment_template VARCHAR(500), -- PDF模板路徑
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 7.4 轉帳單生成與發送
```typescript
// 轉帳單服務
@Injectable()
export class TransferNoticeService {
  async generateMonthlyFeeNotice(userId: string, period: string) {
    // 1. 取得費用計算結果
    const feeRecord = await this.feeService.getMonthlyFee(userId, period);
    
    // 2. 生成轉帳單PDF
    const pdfBuffer = await this.pdfService.generateTransferNotice({
      userInfo: await this.userService.getUserInfo(userId),
      feeRecord,
      dueDate: feeRecord.due_date,
      bankAccount: this.getPlatformBankAccount(),
    });
    
    // 3. 儲存PDF
    const pdfUrl = await this.storageService.uploadPDF(pdfBuffer, `transfers/${period}/${userId}.pdf`);
    
    // 4. 發送訊息
    await this.messageService.sendDirectMessage({
      senderId: 'system',
      senderType: 'system',
      receiverId: userId,
      receiverType: feeRecord.user_type,
      messageType: 'transfer_notice',
      title: `【${period}】平台費用轉帳通知`,
      content: `請於 ${feeRecord.due_date} 前完成轉帳`,
      attachmentUrl: pdfUrl,
      requiresAction: true,
    });
    
    // 5. 發送APP推播
    await this.notificationService.sendPushNotification(userId, {
      title: '平台費用通知',
      body: `請查看 ${period} 月份轉帳單`,
      data: { type: 'transfer_notice', period, feeId: feeRecord.id }
    });
  }
  
  async confirmPayment(feeId: string, proofImageUrl: string) {
    // 1. 更新費用狀態
    await this.feeService.markAsPaid(feeId, proofImageUrl);
    
    // 2. 發送入賬確認訊息
    const feeRecord = await this.feeService.getFeeRecord(feeId);
    
    await this.messageService.sendDirectMessage({
      senderId: 'system',
      senderType: 'system',
      receiverId: feeRecord.user_id,
      receiverType: feeRecord.user_type,
      messageType: 'payment_confirm',
      title: '轉帳已確認',
      content: `您的 ${feeRecord.period} 平台費用已確認入賬`,
      attachmentUrl: proofImageUrl,
    });
  }
}
```

### 7.5 APP訊息功能
- **收件匣**：分類顯示各類型訊息
- **轉帳單專區**：集中管理所有轉帳相關通知
- **即時聊天**：與直屬上下級即時溝通
- **附件預覽**：PDF轉帳單、圖片證明預覽
- **已讀回條**：顯示訊息閱讀狀態
- **行動按鈕**：直接確認轉帳、上傳證明

---

## 8. 技術架構調整

### 6.1 WebSocket 服務
```typescript
@WebSocketGateway()
export class ProductRealtimeGateway {
  @WebSocketServer()
  server: Server;
  
  @SubscribeMessage('subscribe-product')
  handleSubscribe(@MessageBody() data: { productId: string }) {
    // 即時數據推送
  }
}
```

### 6.2 定時任務服務
```typescript
@Injectable()
export class ProductCloseService {
  // 監控商品數量與時間
  async scheduleProductClose(product: B2bProduct) {
    // 時間截止排程
    // 數量監聽
  }
}
```

### 6.3 Redis 快取策略
- **商品即時數據**：5分鐘TTL
- **價格鎖定**：5分鐘TTL
- **用戶會話**：30分鐘TTL
- **熱門商品**：1小時TTL

---

## 7. 實施計劃

### 9.1 階段劃分
| 階段 | 時間 | 主要任務 | 優先級 |
|------|------|----------|--------|
| Phase 14.1 | Week 24 | 財務與收費系統（預繳餘額） | 🔴 最高 |
| Phase 14.2 | Week 25 | 註冊資料完善與開通費用 | 🟠 高 |
| Phase 14.3 | Week 26 | 管理流程改善 | 🟠 高 |
| Phase 14.4 | Week 27 | 即時下單與撤銷機制 | 🟡 中 |
| Phase 14.5 | Week 28 | 商品展示與集購進度 | 🟡 中 |
| Phase 14.6 | Week 29 | 商品截止時間優化 | 🟢 低 |
| Phase 14.7 | Week 30 | 訊息與通知系統 | 🟢 低 |

### 7.2 優先級排序
1. **高優先級**：註冊資料完善、即時下單機制
2. **中優先級**：管理流程改善、商品展示優化
3. **低優先級**：商品截止時間優化、技術基礎設施

### 7.3 風險與緩解
| 風險 | 影響 | 緩解措施 |
|------|------|----------|
| 即時數據同步問題 | 高 | WebSocket + 輪詢雙重機制 |
| 價格鎖定競爭條件 | 中 | Redis 分散式鎖 |
| 驗證流程複雜度 | 中 | 分級驗證，逐步實施 |
| 性能影響 | 低 | 快取優化，監控預警 |

---

## 總結

Phase 14 將建立完整的 B2BC 平台營運體系：

### 核心營運機制
1. **預繳財務系統**：自動扣費、餘額監控、補充通知
2. **個別營業額計算**：精準的費用計算與豁免機制
3. **分級收費政策**：團購主NT$10,000、供應商NT$30,000開通費
4. **彈性費率系統**：0.35%~0.70%營業額抽成

### 用戶體驗增強
1. **簡化註冊**：郵箱+APP驗證為主
2. **即時交易**：無購物車直接下單，1小時撤銷
3. **視覺化進度**：集購數量與門檻價長方圖
4. **智能截止**：時間與數量雙重截止機制

### 關係管理優化
1. **多層關係**：供應商-團購主（多對多）、團購主-消費者（1對多）
2. **地理限制**：5公里服務範圍
3. **審核機制**：高價特殊物件申請審核
4. **直屬溝通**：APP內上下級訊息系統

### 技術架構升級
1. **即時數據**：WebSocket + 輪詢雙重機制
2. **自動化排程**：每月費用計算與扣費
3. **餘額監控**：實時餘額狀態追蹤
4. **通知系統**：多管道訊息發送

### 財務安全與透明度
- **預繳保障**：確保平台費用收取
- **餘額預警**：不足NT$1,000即時通知
- **明細可查**：完整交易記錄與費用明細
- **人工確認**：轉帳入賬雙重驗證

所有設計已充分考慮實際營運需求、用戶體驗與技術可行性，建立可持續的商業模式。

**設計審核**: ✅ 完成  
**財務模型**: ✅ 完整  
**技術可行性**: ✅ 確認  
**實施準備**: 🚀 就緒  
**優先順序**: 🔴 財務系統優先