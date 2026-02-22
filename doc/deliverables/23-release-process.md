# Gemin 統購雲平台 - 版本發布流程

## 📋 概述

本文檔定義 Gemin 統購雲平台的版本發布流程，確保每次發布都能夠穩定、可靠地交付給使用者。流程涵蓋版本規劃、開發、測試、發布和回滾等各個階段。

## 🎯 版本策略

### 1. 版本號規範

採用語意化版本控制（Semantic Versioning）規範：`主版本號.次版本號.修訂版本號`

#### 版本號組成
- **主版本號 (MAJOR)**: 重大變更、不向後相容的 API 變更
- **次版本號 (MINOR)**: 新增功能、向後相容的改進
- **修訂版本號 (PATCH)**: 錯誤修復、安全更新

#### 版本號範例
```
v1.0.0       # 第一個穩定版本
v1.0.1       # 錯誤修復版本
v1.1.0       # 新增功能版本
v2.0.0       # 重大變更版本
v2.1.0-beta.1 # 測試版本
v2.1.0-rc.1  # 發布候選版本
```

#### 預發布版本標籤
- `alpha`: 內部測試版本
- `beta`: 公開測試版本
- `rc`: 發布候選版本
- `snapshot`: 開發快照版本

### 2. 發布週期

#### 常規發布
| 發布類型 | 頻率 | 目標 | 適用版本 |
|----------|------|------|----------|
| **熱修復** | 隨時 | 緊急錯誤修復 | PATCH |
| **小版本** | 每月 | 新增功能 | MINOR |
| **大版本** | 每季 | 重大變更 | MAJOR |

#### 發布時間表
```
2026年發布計劃：
Q1: v1.0.0 (穩定版) → v1.1.0 (功能增強)
Q2: v1.2.0 (支付整合) → v1.3.0 (報表功能)
Q3: v2.0.0 (架構重構) → v2.1.0 (AI功能)
Q4: v2.2.0 (國際化) → v2.3.0 (生態擴展)
```

### 3. 支援策略

#### 版本支援週期
| 版本系列 | 功能支援 | 安全更新 | 結束支援 |
|----------|----------|----------|----------|
| **v1.x** | 12 個月 | 18 個月 | 2027-06-30 |
| **v2.x** | 12 個月 | 18 個月 | 2027-12-31 |

#### 升級路徑
```
v1.0.x → v1.1.x → v1.2.x → v2.0.x
      ↳ v1.0.x → v1.1.x → v2.0.x（不推薦）
```

## 🚀 發布流程總覽

### 1. 流程圖
```mermaid
graph TD
    A[版本規劃] --> B[功能開發]
    B --> C[功能測試]
    C --> D[整合測試]
    D --> E{UAT測試}
    E -->|通過| F[發布準備]
    E -->|失敗| G[修復問題]
    G --> C
    F --> H[生產部署]
    H --> I[監控驗證]
    I --> J{驗證通過?}
    J -->|是| K[發布完成]
    J -->|否| L[回滾部署]
    L --> M[問題調查]
    M --> G
```

### 2. 角色與責任

#### 發布經理（Release Manager）
- 制定發布計劃和時間表
- 協調各團隊工作
- 管理發布風險
- 最終批准發布

#### 開發團隊（Development Team）
- 實現功能需求
- 編寫單元測試
- 修復發現的問題
- 更新技術文件

#### 測試團隊（QA Team）
- 制定測試計劃
- 執行各類測試
- 報告測試結果
- 驗證修復方案

#### 運維團隊（Operations Team）
- 準備生產環境
- 執行部署操作
- 監控系統狀態
- 執行回滾操作

## 📅 發布階段詳解

### 1. 規劃階段（T-21 天）

#### 版本規劃會議
**參與者**: 產品經理、技術主管、測試負責人、發布經理

**會議議程**:
1. **回顧上次發布**: 檢討問題和改進點
2. **確定版本範圍**: 功能清單和優先級
3. **資源分配**: 開發、測試、運維資源
4. **時間表制定**: 里程碑和交付日期
5. **風險評估**: 識別潛在風險和緩解措施

#### 發布計劃文件
```markdown
# 發布計劃: v1.2.0

## 基本資訊
- **版本號**: v1.2.0
- **發布日期**: 2026-03-20
- **發布經理**: @john_doe
- **目標**: 新增支付整合和報表功能

## 功能範圍
### 核心功能
1. **支付系統整合**（高優先級）
   - 支援信用卡支付
   - 新增電子發票功能
   - 支付狀態追蹤

2. **報表系統增強**（中優先級）
   - 銷售報表優化
   - 庫存報表新增
   - 導出功能改進

### 技術改進
1. **性能優化**
   - 資料庫查詢優化
   - 快取策略改進
   - 圖片載入優化

2. **安全性更新**
   - 更新依賴套件
   - 安全漏洞修復
   - 權限檢查強化

## 里程碑
| 日期 | 里程碑 | 負責人 |
|------|--------|--------|
| 2026-02-28 | 功能開發完成 | 開發團隊 |
| 2026-03-07 | 整合測試完成 | 測試團隊 |
| 2026-03-14 | UAT 測試完成 | 業務團隊 |
| 2026-03-18 | 發布準備完成 | 發布經理 |
| 2026-03-20 | 正式發布 | 運維團隊 |

## 風險與緩解措施
| 風險 | 可能性 | 影響 | 緩解措施 |
|------|--------|------|----------|
| 支付整合延遲 | 中 | 高 | 準備備用支付方案 |
| 性能問題 | 低 | 中 | 提前進行壓力測試 |
| 第三方服務故障 | 低 | 高 | 監控和快速回滾機制 |
```

### 2. 開發階段（T-14 天）

#### 功能開發
**分支策略**:
```bash
# 創建發布分支
git checkout develop
git pull origin develop
git checkout -b release/v1.2.0

# 功能分支合併到發布分支
git checkout release/v1.2.0
git merge feature/payment-integration
git merge feature/reports-enhancement
```

**開發準則**:
- 所有新功能必須有單元測試
- 代碼必須通過靜態分析
- 遵循程式碼風格指南
- 更新相關文件

#### 每日站立會議
**時間**: 每天上午 10:00
**參與者**: 開發團隊、測試團隊、產品負責人

**討論重點**:
1. 昨天完成的工作
2. 今天計劃的工作
3. 遇到的障礙和問題
4. 需要協調的事項

### 3. 測試階段（T-7 天）

#### 測試計劃
```yaml
# 測試計劃範例
測試階段:
  整合測試:
    時間: 3天
    範圍: 所有新功能
    環境: 測試環境
    目標: 功能完整性
  
  UAT測試:
    時間: 3天
    範圍: 關鍵業務流程
    環境: UAT環境
    目標: 業務驗證
  
  性能測試:
    時間: 1天
    範圍: 高頻交易
    環境: 性能測試環境
    目標: 性能基準
```

#### 測試執行
**整合測試**:
```bash
# 運行所有測試
melos test

# 生成測試報告
melos test --coverage
genhtml coverage/lcov.info -o coverage/html

# 檢查測試覆蓋率
open coverage/html/index.html
```

**UAT 測試**:
1. **測試案例準備**: 業務關鍵流程測試案例
2. **測試環境準備**: 模擬生產環境的 UAT 環境
3. **測試執行**: 業務團隊執行測試
4. **問題追蹤**: 使用 JIRA/Trello 追蹤問題

**性能測試**:
```bash
# 使用 k6 進行壓力測試
k6 run --vus 100 --duration 30m tests/load-test.js

# 監控指標
- 回應時間 (P95 < 2秒)
- 錯誤率 (< 0.1%)
- 吞吐量 (> 100 req/s)
```

#### 缺陷管理
**缺陷分類**:
- **P0 (緊急)**: 系統崩潰、安全漏洞
- **P1 (高)**: 主要功能失效
- **P2 (中)**: 次要功能問題
- **P3 (低)**: 界面問題、文字錯誤

**缺陷處理流程**:
1. 測試團隊報告缺陷
2. 開發團隊評估和修復
3. 測試團隊驗證修復
4. 缺陷關閉和記錄

### 4. 發布準備階段（T-3 天）

#### 發布檢查清單

**代碼檢查**:
- [ ] 所有測試通過
- [ ] 代碼覆蓋率達標
- [ ] 靜態分析無錯誤
- [ ] 無安全漏洞
- [ ] 依賴套件已更新

**文件檢查**:
- [ ] 變更日誌已更新
- [ ] 使用者文件已更新
- [ ] API 文件已更新
- [ ] 部署指南已更新
- [ ] 已知問題已記錄

**部署準備**:
- [ ] 部署腳本已測試
- [ ] 資料庫遷移已準備
- [ ] 環境變數已配置
- [ ] 備份計劃已確認
- [ ] 回滾計劃已準備

#### 變更日誌（CHANGELOG）
```markdown
# 變更日誌

## [1.2.0] - 2026-03-20

### 新增功能
- **支付系統整合**: 新增信用卡支付功能
- **電子發票**: 支援自動開立電子發票
- **進階報表**: 新增銷售趨勢分析報表
- **批量操作**: 支援商品批量上架和下架

### 功能改進
- **性能優化**: 訂單查詢速度提升 40%
- **UI 改進**: 商品管理界面重新設計
- **錯誤處理**: 改善錯誤訊息和用戶指引
- **通知系統**: 新增推播通知功能

### 錯誤修復
- 修復購物車金額計算錯誤
- 修復圖片上傳失敗問題
- 修復訂單狀態同步問題
- 修復頁面載入閃爍問題

### 安全性更新
- 更新 Flutter 到 3.25.0
- 修復 XSS 潛在漏洞
- 加強 API 權限檢查
- 改善密碼安全性

### 已知問題
- iOS 14 以下版本可能存在相容性問題
- 某些瀏覽器自動填充功能異常
- 高峰時段可能響應較慢

### 升級說明
1. 備份資料庫和檔案
2. 執行資料庫遷移腳本
3. 更新環境變數配置
4. 重新啟動所有服務
```

#### 發布通知
**內部通知**:
- 團隊郵件列表
- Slack/Teams 頻道
- 專案管理工具

**外部通知**:
- 官方部落格
- 社群媒體
- 客戶郵件通知
- 應用商店更新說明

### 5. 部署階段（T-0 天）

#### 部署時間窗口
- **維護窗口**: 02:00 - 06:00 (本地時間)
- **預計停機時間**: 30 分鐘
- **最大允許停機時間**: 2 小時

#### 部署前檢查
```bash
# 1. 系統健康檢查
./scripts/health-check.sh

# 2. 備份生產環境
./scripts/backup-production.sh

# 3. 驗證備份完整性
./scripts/verify-backup.sh

# 4. 檢查資源使用率
./scripts/check-resources.sh
```

#### 部署步驟
**藍綠部署策略**:

```bash
# 階段 1: 部署新版本到綠色環境
docker-compose -f docker-compose.production.green.yml up -d

# 階段 2: 運行健康檢查
curl -f http://green.example.com/api/health

# 階段 3: 切換流量
./scripts/switch-traffic.sh --from blue --to green

# 階段 4: 監控新版本
./scripts/monitor-deployment.sh --environment green

# 階段 5: 清理舊版本（24小時後）
docker-compose -f docker-compose.production.blue.yml down
```

**金絲雀部署策略**:
```bash
# 階段 1: 部署到金絲雀節點（5% 流量）
kubectl apply -f deployment-canary.yaml

# 階段 2: 監控金絲雀節點
kubectl get pods -l app=gemin,version=1.2.0

# 階段 3: 逐步增加流量（5% → 25% → 50% → 100%）
kubectl apply -f ingress-canary.yaml

# 階段 4: 全面部署
kubectl apply -f deployment-full.yaml
```

#### 資料庫遷移
**無停機遷移**:
```sql
-- 1. 創建新表格（與舊表格並存）
CREATE TABLE orders_new LIKE orders;

-- 2. 遷移資料（分批進行）
INSERT INTO orders_new SELECT * FROM orders WHERE id BETWEEN 1 AND 1000;

-- 3. 切換應用程式使用新表格
-- 4. 完成剩餘資料遷移
-- 5. 刪除舊表格（確認無誤後）
DROP TABLE orders;
```

**遷移檢查清單**:
- [ ] 遷移腳本已測試
- [ ] 回滾腳本已準備
- [ ] 資料完整性驗證
- [ ] 索引和約束檢查
- [ ] 性能影響評估

### 6. 驗證階段（T+0 天）

#### 部署後驗證
**自動化驗證**:
```bash
# 運行冒煙測試
./scripts/smoke-test.sh

# 檢查服務狀態
curl -f https://api.gemin.com/health

# 驗證功能點
./scripts/feature-validation.sh

# 性能基準測試
./scripts/performance-baseline.sh
```

**手動驗證**:
1. **關鍵功能測試**:
   - 用戶登入和驗證
   - 商品瀏覽和搜索
   - 購物車和結帳流程
   - 訂單管理和追蹤

2. **整合點驗證**:
   - 支付閘道連線
   - 第三方 API 呼叫
   - 郵件和通知發送
   - 檔案上傳和下載

3. **監控指標檢查**:
   - 錯誤率和異常監控
   - 回應時間和延遲
   - 資源使用率
   - 業務指標

#### 監控與告警
**關鍵監控指標**:
```yaml
服務健康:
  - 可用性: > 99.9%
  - 錯誤率: < 0.1%
  - 回應時間: P95 < 2秒

業務指標:
  - 訂單成功率: > 99%
  - 支付成功率: > 98%
  - 用戶活躍度: 正常範圍

資源使用:
  - CPU 使用率: < 80%
  - 記憶體使用率: < 85%
  - 磁碟使用率: < 90%
```

**告警規則**:
- **緊急告警**（立即處理）: 服務不可用、安全漏洞
- **重要告警**（1小時內處理）: 性能下降、錯誤增加
- **警告告警**（4小時內處理）: 資源使用率高、慢查詢

### 7. 發布完成階段（T+1 天）

#### 發布後檢查
**24小時監控報告**:
```markdown
# 發布後監控報告: v1.2.0

## 基本資訊
- 發布版本: v1.2.0
- 發布時間: 2026-03-20 02:30
- 監測時段: 2026-03-20 02:30 - 2026-03-21 02:30

## 系統指標
### 可用性
- 整體可用性: 99.95%
- 服務中斷: 0 次
- 平均恢復時間: N/A

### 性能表現
- 平均回應時間: 1.2秒 (P95: 1.8秒)
- 每秒請求數: 125 req/s (峰值: 250 req/s)
- 錯誤率: 0.05%

### 資源使用
- CPU 使用率: 平均 45%，峰值 75%
- 記憶體使用率: 平均 60%，峰值 85%
- 磁碟使用率: 65%

## 業務指標
### 用戶活動
- 活躍用戶數: 12,345 (+8%)
- 新註冊用戶: 567 (+12%)
- 訂單數量: 3,456 (+15%)

### 交易指標
- 支付成功率: 99.2%
- 平均訂單金額: $245 (+5%)
- 退貨率: 0.8% (-0.2%)

## 問題記錄
### 已解決問題
1. **支付超時問題** (03:15)
   - 影響: 5% 支付請求
   - 原因: 第三方 API 響應慢
   - 解決: 增加超時時間和重試機制
   - 狀態: 已解決

2. **圖片載入緩慢** (08:30)
   - 影響: 商品頁面
   - 原因: CDN 快取未生效
   - 解決: 清除 CDN 快取
   - 狀態: 已解決

### 待處理問題
1. **iOS 推播通知延遲**
   - 影響: 部分 iOS 用戶
   - 優先級: 中
   - 計劃修復: v1.2.1

## 結論與建議
✅ **發布成功**: 所有關鍵指標達到預期
✅ **功能正常**: 新增支付和報表功能運作正常
⚠️ **需要注意**: 監控到第三方 API 偶發性慢響應
📋 **後續行動**: 優化第三方 API 的容錯處理
```

#### 發布回顧會議
**時間**: 發布後 3-5 個工作日
**參與者**: 所有相關團隊成員

**會議議程**:
1. **發布結果回顧**: 數據分析和指標評估
2. **流程檢討**: 發布流程中的問題和改進點
3. **技術檢討**: 技術問題和解決方案
4. **經驗分享**: 成功經驗和最佳實踐
5. **改進計劃**: 制定具體的改進措施

**回顧模板**:
```markdown
# 發布回顧: v1.2.0

## 哪些做得好？
1. 自動化測試覆蓋全面，減少了人為錯誤
2. 藍綠部署策略有效，實現了零停機部署
3. 監控系統及時發現問題，快速響應

## 哪些可以改進？
1. 第三方 API 依賴性過高，需要更好的容錯設計
2. 資料庫遷移腳本測試不足，導致臨時問題
3. 發布通知可以更早發送給用戶

## 具體改進措施
1. 建立第三方服務健康檢查和熔斷機制（負責人: @dev-lead）
2. 加強資料庫遷移腳本的測試環境（負責人: @dba）
3. 優化發布通知流程和時間（負責人: @product-manager）

## 下次發布計劃
- 目標版本: v1.2.1 (熱修復版本)
- 計劃日期: 2026-03-27
- 主要內容: 修復發現的問題和性能優化
```

## 🔄 回滾流程

### 1. 回滾觸發條件

#### 自動回滾條件（監控系統觸發）
- 服務可用性低於 99%
- 錯誤率超過 5%
- 關鍵功能完全失效
- 安全漏洞被發現

#### 手動回滾條件（人工決策）
- 嚴重性能問題
- 資料一致性问题
- 用戶體驗嚴重下降
- 業務邏輯錯誤

### 2. 回滾決策流程

```mermaid
graph TD
    A[發現問題] --> B{問題嚴重性評估}
    B -->|緊急| C[立即回滾]
    B -->|嚴重| D[1小時內回滾]
    B -->|中等| E[4小時內評估]
    B -->|輕微| F[24小時內修復]
    
    C --> G[執行回滾]
    D --> G
    E --> H{修復或回滾?}
    H -->|修復| I[嘗試修復]
    H -->|回滾| G
    I --> J{修復成功?}
    J -->|是| K[繼續監控]
    J -->|否| G
    
    G --> L[回滾完成]
    L --> M[問題調查]
    M --> N[制定修復方案]
```

### 3. 回滾執行步驟

#### 準備階段
```bash
# 1. 通知相關團隊
./scripts/notify-teams.sh --type rollback --reason "支付功能異常"

# 2. 確認回滾目標版本
git tag -l "v*" | grep -E "^v1\.1\." | sort -V | tail -1

# 3. 準備回滾腳本
./scripts/prepare-rollback.sh --from v1.2.0 --to v1.1.3
```

#### 執行階段
```bash
# 1. 停止新版本服務
docker-compose -f docker-compose.production.green.yml down

# 2. 啟動舊版本服務
docker-compose -f docker-compose.production.blue.yml up -d

# 3. 切換流量回舊版本
./scripts/switch-traffic.sh --from green --to blue

# 4. 資料庫回滾（如有需要）
./scripts/rollback-database.sh --version v1.1.3
```

#### 驗證階段
```bash
# 1. 驗證回滾後系統健康
./scripts/health-check.sh

# 2. 驗證關鍵功能
./scripts/validate-critical-features.sh

# 3. 監控系統恢復情況
./scripts/monitor-recovery.sh
```

### 4. 回滾後處理

#### 問題調查
1. **根本原因分析**:
   - 收集相關日誌和指標
   - 重現問題場景
   - 分析技術和流程原因

2. **影響評估**:
   - 受影響的用戶範圍
   - 業務影響程度
   - 品牌和信譽影響

#### 修復計劃
```markdown
# 回滾問題修復計劃

## 問題描述
支付功能在 v1.2.0 中出現異常，導致 15% 支付失敗

## 根本原因
第三方支付 API 響應格式變更，客戶端解析邏輯未同步更新

## 修復方案
1. **短期修復**: 更新 API 客戶端解析邏輯
2. **中期改善**: 增加支付閘道相容性檢查
3. **長期預防**: 建立第三方服務變更通知機制

## 時間表
- 2026-03-21: 完成根本原因分析
- 2026-03-22: 開發和測試修復方案
- 2026-03-23: 重新發布 v1.2.1
```

## 🛠️ 工具與自動化

### 1. 發布自動化工具

#### 發布流水線
```yaml
# .github/workflows/release.yml
name: Release Pipeline

on:
  push:
    tags:
      - 'v*'

jobs:
  build-and-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Run tests
        run: melos test
        
      - name: Build artifacts
        run: |
          cd supplier_app && flutter build apk --release
          cd ../leader_app && flutter build apk --release
          
      - name: Upload artifacts
        uses: actions/upload-artifact@v4
        with:
          name: release-${{ github.ref_name }}
          path: |
            supplier_app/build/app/outputs/flutter-apk/app-release.apk
            leader_app/build/app/outputs/flutter-apk/app-release.apk
  
  deploy-staging:
    needs: build-and-test
    runs-on: ubuntu-latest
    if: endsWith(github.ref_name, '-rc') || endsWith(github.ref_name, '-beta')
    steps:
      - name: Deploy to staging
        run: ./scripts/deploy-staging.sh --version ${{ github.ref_name }}
  
  deploy-production:
    needs: build-and-test
    runs-on: ubuntu-latest
    if: startsWith(github.ref_name, 'v') && !contains(github.ref_name, '-')
    steps:
      - name: Deploy to production
        run: ./scripts/deploy-production.sh --version ${{ github.ref_name }}
```

#### 版本管理工具
```bash
# 創建新版本
./scripts/create-release.sh --type minor --notes "新增支付功能"

# 自動更新版本號
npm version patch  # 修訂版本
npm version minor  # 次版本
npm version major  # 主版本

# 生成變更日誌
npx conventional-changelog -p angular -i CHANGELOG.md -s
```

### 2. 監控與告警工具

#### 監控配置
```yaml
# prometheus.yml
scrape_configs:
  - job_name: 'gemin-platform'
    static_configs:
      - targets: ['app.gemin.com:9090']
    
  - job_name: 'postgresql'
    static_configs:
      - targets: ['db.gemin.com:9187']
    
  - job_name: 'nginx'
    static_configs:
      - targets: ['nginx.gemin.com:9113']
```

#### 告警規則
```yaml
# alert-rules.yml
groups:
  - name: gemin-alerts
    rules:
      - alert: HighErrorRate
        expr: rate(http_requests_total{status=~"5.."}[5m]) > 0.05
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "高錯誤率警報"
          description: "5分鐘內錯誤率超過 5%"
          
      - alert: ServiceDown
        expr: up == 0
        for: 1m
        labels:
          severity: critical
        annotations:
          summary: "服務不可用"
          description: "{{ $labels.instance }} 服務不可用"
```

### 3. 部署工具

#### Docker 配置
```dockerfile
# Dockerfile
FROM alpine:3.18

# 安裝運行時依賴
RUN apk add --no-cache ca-certificates tzdata

# 複製應用程式
COPY pocketbase /usr/local/bin/pocketbase
COPY pb_data /pb_data

# 設置環境變數
ENV PB_DATA_DIR=/pb_data

# 暴露端口
EXPOSE 8090

# 啟動命令
CMD ["/usr/local/bin/pocketbase", "serve", "--http=0.0.0.0:8090"]
```

#### Kubernetes 配置
```yaml
# deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: gemin-platform
spec:
  replicas: 3
  selector:
    matchLabels:
      app: gemin-platform
  template:
    metadata:
      labels:
        app: gemin-platform
    spec:
      containers:
      - name: app
        image: gemin-platform:{{ .Values.image.tag }}
        ports:
        - containerPort: 8090
        readinessProbe:
          httpGet:
            path: /api/health
            port: 8090
          initialDelaySeconds: 10
          periodSeconds: 5
```

## 📊 指標與報告

### 1. 發布成功率指標

#### 發布成功率計算
```
發布成功率 = (成功發布次數 / 總發布次數) × 100%
```

**目標**: ≥ 95%

#### 發布指標追蹤
| 指標 | 目標 | 實際 | 狀態 |
|------|------|------|------|
| 發布成功率 | ≥ 95% | 96% | ✅ |
| 平均發布時間 | ≤ 4小時 | 3.2小時 | ✅ |
| 回滾率 | ≤ 5% | 3% | ✅ |
| 平均修復時間 | ≤ 2小時 | 1.5小時 | ✅ |

### 2. 發布效果評估

#### 業務指標對比
```sql
-- 發布前後業務指標對比
SELECT 
  '發布前' as 時期,
  AVG(訂單金額) as 平均訂單金額,
  COUNT(DISTINCT 用戶ID) as 活躍用戶數,
  SUM(支付成功) / COUNT(*) as 支付成功率
FROM 訂單表
WHERE 日期 BETWEEN '2026-03-13' AND '2026-03-19'

UNION ALL

SELECT 
  '發布後' as 時期,
  AVG(訂單金額),
  COUNT(DISTINCT 用戶ID),
  SUM(支付成功) / COUNT(*)
FROM 訂單表
WHERE 日期 BETWEEN '2026-03-20' AND '2026-03-26'
```

#### 用戶滿意度調查
**調查內容**:
1. 新功能易用性評分（1-5分）
2. 系統穩定性評分（1-5分）
3. 性能體驗評分（1-5分）
4. 問題解決滿意度（1-5分）

**目標**: 平均分 ≥ 4.0

### 3. 持續改進指標

#### 流程改進追蹤
| 改進項目 | 實施前 | 實施後 | 改善效果 |
|----------|--------|--------|----------|
| 自動化測試覆蓋率 | 65% | 85% | +20% |
| 部署時間 | 6小時 | 3.2小時 | -47% |
| 人為錯誤次數 | 每月 3次 | 每月 1次 | -67% |
| 平均修復時間 | 4小時 | 1.5小時 | -62% |

## 📚 附錄

### 1. 緊急聯絡清單

#### 技術聯絡人
| 角色 | 姓名 | 聯絡方式 | 值班時間 |
|------|------|----------|----------|
| 發布經理 | 張大明 | 0912-345-678 | 24/7 |
| 技術主管 | 李曉華 | 0912-345-679 | 08:00-22:00 |
| 後端開發 | 王建國 | 0912-345-680 | 09:00-18:00 |
| 前端開發 | 陳美麗 | 0912-345-681 | 09:00-18:00 |
| 系統運維 | 劉強 | 0912-345-682 | 24/7 |

#### 業務聯絡人
| 角色 | 姓名 | 聯絡方式 | 負責範圍 |
|------|------|----------|----------|
| 產品經理 | 黃文婷 | 0912-345-683 | 產品決策 |
| 客戶成功 | 林志豪 | 0912-345-684 | 客戶溝通 |
| 業務分析 | 吳佳欣 | 0912-345-685 | 數據分析 |

### 2. 常用命令參考

#### 版本管理
```bash
# 查看當前版本
git describe --tags --abbrev=0

# 創建新版本標籤
git tag -a v1.2.0 -m "Release v1.2.0"
git push origin v1.2.0

# 查看發布歷史
git log --oneline --decorate --tags --no-walk
```

#### 部署操作
```bash
# 部署到測試環境
./scripts/deploy.sh --environment staging --version v1.2.0-rc.1

# 部署到生產環境
./scripts/deploy.sh --environment production --version v1.2.0

# 回滾部署
./scripts/rollback.sh --environment production --to-version v1.1.3
```

#### 監控與診斷
```bash
# 查看服務日誌
docker-compose logs -f --tail=100

# 檢查服務健康
curl -f https://api.gemin.com/health

# 查看性能指標
./scripts/check-metrics.sh --time-range 1h
```

### 3. 模板文件

#### 發布計劃模板
[參見本文檔的「發布計劃文件」部分]

#### 變更日誌模板
[參見本文檔的「變更日誌」部分]

#### 回顧會議模板
[參見本文檔的「發布回顧會議」部分]

---

**最後更新**: 2026-02-20  
**文件版本**: 1.0.0  
**適用對象**: 發布經理、開發團隊、測試團隊、運維團隊

**重要提醒**: 所有發布必須嚴格遵循本流程。特殊情況需要發布經理批准並記錄原因。
