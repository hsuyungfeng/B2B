# IndividualRevenueDetail 實體創建總結

## 完成任務

✅ **Phase 14 財務系統的個別營業額明細實體 (IndividualRevenueDetail)** 已成功創建。

## 文件位置

1. **實體文件**: `api-server/src/modules/finance/entities/individual-revenue-detail.entity.ts`
2. **設計文檔**: `doc/individual-revenue-detail-design.md`
3. **測試程式**: `doc/individual-revenue-detail-test.js`
4. **測試總結**: `doc/individual-revenue-detail-summary.md`

## 實體特性

### 1. 基本欄位 (符合設計文檔要求)
- ✅ `id`: UUID 主鍵
- ✅ `userId`: 用戶ID (外鍵關聯到 users 表)
- ✅ `userType`: 用戶類型 (UserRole 枚舉)
- ✅ `orderId`: 訂單ID
- ✅ `orderType`: 訂單類型 (OrderType 枚舉)
- ✅ `revenueAmount`: 營業額金額 (decimal)
- ✅ `revenueDate`: 營業額日期 (Date)
- ✅ `calculatedFeeRate`: 計算費率 (decimal，可選)
- ✅ `calculatedFeeAmount`: 計算費用 (decimal，可選)
- ✅ `isIncludedInMonthlyFee`: 是否計入月費 (boolean，預設 true)
- ✅ `createdAt`: 創建時間
- ✅ `updatedAt`: 更新時間

### 2. 關聯關係
- ✅ 與 User 實體的 ManyToOne 關聯
- ✅ 適當的索引和唯一約束

### 3. 枚舉定義
- ✅ `OrderType`: B2B, B2C
- ✅ 使用現有的 `UserRole` 枚舉

### 4. 財務規則實現
- ✅ 每個訂單對每個用戶只計算一次營業額 (唯一約束)
- ✅ 營業額歸屬雙方都計入（供應商和團購主）
- ✅ 用於計算月平台費的基礎數據
- ✅ 月營業額低於 NT$1,000 免收費

### 5. 業務方法
- ✅ `calculateFeeAmount()` - 計算費用的方法
- ✅ 完整的驗證方法
- ✅ 狀態檢查方法
- ✅ 工廠方法 (createForSupplier, createForLeader, createForB2BOrder, createForB2COrder)

### 6. 技術要求
- ✅ 使用 TypeORM 裝飾器
- ✅ 符合專案代碼風格
- ✅ 使用現有的常量文件 (`finance.constants.ts`)
- ✅ 添加適當的索引和唯一約束
- ✅ 實現必要的業務方法

## 索引和約束

### 唯一約束
```typescript
@Unique(['orderId', 'userId']) // 每個訂單對每個用戶只計算一次
```

### 索引
```typescript
@Index('idx_user_id', ['userId'])          // 加速按用戶查詢
@Index('idx_revenue_date', ['revenueDate']) // 加速按日期查詢
@Index('idx_order_id', ['orderId'])        // 加速按訂單查詢
@Index('idx_user_type', ['userType'])      // 加速按用戶類型查詢
```

## 與 MonthlyPlatformFee 的整合

`IndividualRevenueDetail` 實體與現有的 `MonthlyPlatformFee` 實體完美整合：

1. **數據一致性**: 使用相同的財務常量 (`FINANCIAL_PRECISION`, `MONTHLY_PLATFORM_FEE`)
2. **費率一致性**: 相同的費率範圍 (0.35% - 0.70%)
3. **免收費規則**: 相同的免收費閾值 (NT$1,000)
4. **錯誤訊息**: 使用相同的錯誤訊息常量

## 測試驗證

✅ **所有測試通過**:
- 工廠方法測試
- 計算費用測試
- 免收費規則測試
- 月費計算排除測試
- 摘要方法測試
- 數值獲取方法測試

## 代碼質量

✅ **TypeScript 編譯**: 無錯誤
✅ **ESLint 檢查**: 無錯誤
✅ **代碼風格**: 符合專案現有風格
✅ **文檔完整**: 包含完整的中文註釋和文檔

## 下一步建議

1. **數據庫遷移**: 創建對應的數據庫遷移腳本
2. **Repository 創建**: 創建 `IndividualRevenueDetailRepository`
3. **Service 層**: 創建對應的服務層邏輯
4. **API 端點**: 創建相關的 API 端點
5. **集成測試**: 與 `MonthlyPlatformFee` 服務進行集成測試

## 業務價值

此實體的創建為 Phase 14 財務系統提供了關鍵的基礎數據結構：

1. **精確計算**: 支持精確的月平台費計算
2. **審計追蹤**: 提供完整的營業額明細記錄
3. **靈活配置**: 支持費用排除和特殊處理
4. **性能優化**: 通過索引優化查詢性能
5. **數據完整性**: 通過約束確保數據一致性