# 生產環境 PostgreSQL 遷移計劃

## 概述
本文件描述將 Gemin 統購雲平台從 SQLite 遷移至 PostgreSQL 的生產環境遷移計劃。基於 Phase 8 驗證的 pgloader 遷移方案，確保平穩過渡與最小化服務中斷時間。

## 遷移目標
- **零資料遺失**：完整遷移所有業務資料
- **最小停機時間**：目標 < 30 分鐘
- **業務連續性**：遷移後所有功能正常運作
- **可回滾**：準備完整回滾方案以應對意外狀況

## 遷移前提條件

### 環境要求
- **來源資料庫**：PocketBase SQLite (`pb_data/data.db`)
- **目標資料庫**：PostgreSQL 15+ with PostGIS 擴展
- **遷移工具**：pgloader (Docker 映像 `dimitri/pgloader:latest`)
- **網路環境**：來源與目標資料庫可互相連通

### 前置檢查清單
- [ ] 確認現有 SQLite 資料庫完整備份
- [ ] 驗證 PostgreSQL 伺服器資源充足 (CPU, RAM, 儲存空間)
- [ ] 確認網路與防火牆配置允許連線
- [ ] 準備遷移監控與告警機制
- [ ] 通知相關使用者遷移時程

## 遷移時程規劃

### 遷移窗口選擇
- **建議時間**：週日凌晨 02:00-04:00 (業務低峰期)
- **預計停機時間**：30 分鐘
- **遷移總時程**：2 小時（含前置準備與遷移後驗證）

### 時程表
| 時間 | 階段 | 工作內容 | 負責人 | 預計時長 |
|------|------|----------|--------|----------|
| T-24h | 準備階段 | 1. 生產環境 PostgreSQL 伺服器準備<br>2. 網路與防火牆配置<br>3. 備份現有 SQLite 資料庫 | 系統管理員 | 4 小時 |
| T-2h | 遷移前檢查 | 1. 驗證備份完整性<br>2. 檢查系統健康狀態<br>3. 通知使用者即將停機 | 開發團隊 | 1 小時 |
| T-30m | 服務停止 | 1. 停止 PocketBase 服務<br>2. 確認無新資料寫入<br>3. 執行最終 SQLite 備份 | 開發團隊 | 30 分鐘 |
| T-0 | 遷移執行 | 1. 執行 pgloader 遷移腳本<br>2. 監控遷移進度與錯誤<br>3. 驗證資料完整性 | 開發團隊 | 15-30 分鐘 |
| T+30m | 服務切換 | 1. 更新 PocketBase 配置使用 PostgreSQL<br>2. 啟動新服務<br>3. 執行基本功能測試 | 開發團隊 | 30 分鐘 |
| T+1h | 遷移後驗證 | 1. 完整功能驗證測試<br>2. 效能基準測試<br>3. 監控告警設定驗證 | QA 團隊 | 1 小時 |
| T+2h | 上線確認 | 1. 確認系統穩定運行<br>2. 通知使用者服務恢復<br>3. 監控系統異常 | 開發團隊 | 持續監控 |

## 遷移步驟詳述

### 步驟 1：遷移前準備 (T-24h)

#### 1.1 PostgreSQL 伺服器準備
```bash
# 使用 Docker 啟動 PostgreSQL with PostGIS
docker run -d \
  --name postgres-production \
  --network gemin-prod-net \
  -e POSTGRES_USER=gemin \
  -e POSTGRES_PASSWORD=<secure_password> \
  -e POSTGRES_DB=gemin \
  -p 5432:5432 \
  -v /data/postgres:/var/lib/postgresql/data \
  postgis/postgis:15-3.4-alpine

# 驗證 PostgreSQL 連線
docker exec postgres-production psql -U gemin -d gemin -c "SELECT version();"
```

#### 1.2 網路與防火牆配置
- 允許遷移伺服器存取 PostgreSQL 連接埠 (5432)
- 設定 VPN 或安全群組規則
- 測試網路連通性

#### 1.3 SQLite 完整備份
```bash
# 備份現有資料庫
cd /path/to/pb_data
cp data.db data.db.backup.$(date +%Y%m%d_%H%M%S)

# 驗證備份完整性
sqlite3 data.db.backup "PRAGMA integrity_check;"
```

### 步驟 2：遷移前檢查 (T-2h)

#### 2.1 系統健康檢查
```bash
# 檢查 PocketBase 服務狀態
systemctl status pocketbase

# 檢查磁碟空間
df -h /path/to/pb_data

# 檢查記憶體使用情況
free -h
```

#### 2.2 使用者通知
- 發送系統公告：預計停機時間與影響範圍
- 通知客服團隊準備應對使用者詢問
- 更新系統狀態頁面

### 步驟 3：服務停止 (T-30m)

#### 3.1 停止 PocketBase 服務
```bash
# 停止服務
systemctl stop pocketbase

# 確認服務已停止
systemctl status pocketbase

# 檢查是否仍有連線
netstat -an | grep 8090
```

#### 3.2 執行最終 SQLite 備份
```bash
# 建立遷移前最終備份
cd /path/to/pb_data
cp data.db data.db.migration_final.$(date +%Y%m%d_%H%M%S)

# 計算備份檔案 MD5 以供驗證
md5sum data.db.migration_final.*
```

### 步驟 4：遷移執行 (T-0)

#### 4.1 執行 pgloader 遷移
```bash
# 使用 pgloader Docker 映像執行遷移
docker run --rm \
  --name pgloader-migration \
  --network gemin-prod-net \
  -v "/path/to/pb_data/data.db:/tmp/data.db:ro" \
  dimitri/pgloader:latest \
  pgloader /dev/stdin << EOF
LOAD DATABASE
    FROM sqlite:///tmp/data.db
    INTO postgresql://gemin:<secure_password>@postgres-production:5432/gemin
    
    WITH include drop, create tables, create indexes, reset sequences,
         foreign keys, downcase identifiers, disable triggers
    
    SET maintenance_work_mem to '128MB',
        work_mem to '12MB',
        search_path to 'public'
    
    CAST type datetime to timestamptz drop default drop not null using zero-dates-to-null,
          type date to timestamptz drop default drop not null using zero-dates-to-null,
          type integer to bigint,
          type bigint when (= precision 19) to bigserial drop typemod;
EOF
```

#### 4.2 監控遷移進度
- 監控 pgloader 輸出日誌
- 檢查錯誤與警告訊息
- 監控 PostgreSQL 資源使用情況

#### 4.3 遷移驗證
```bash
# 驗證表格數量
docker exec postgres-production psql -U gemin -d gemin -c "\dt" | wc -l

# 驗證資料筆數比對
# 比較 SQLite 與 PostgreSQL 的關鍵表格記錄數
```

### 步驟 5：服務切換 (T+30m)

#### 5.1 更新 PocketBase 配置
```bash
# 修改 PocketBase 環境變數
cat > /etc/pocketbase/.env << EOF
PB_DB_TYPE=postgres
PB_DB_HOST=postgres-production
PB_DB_PORT=5432
PB_DB_NAME=gemin
PB_DB_USER=gemin
PB_DB_PASS=<secure_password>
PB_DB_SSLMODE=disable
EOF
```

#### 5.2 啟動新服務
```bash
# 啟動 PocketBase 服務
systemctl start pocketbase

# 檢查服務狀態
systemctl status pocketbase

# 驗證 API 可存取
curl -f http://localhost:8090/api/health
```

### 步驟 6：遷移後驗證 (T+1h)

#### 6.1 功能驗證測試
```bash
# 測試認證功能
curl -X POST http://localhost:8090/api/collections/suppliers_auth/auth-with-password \
  -H "Content-Type: application/json" \
  -d '{"identity":"test@example.com","password":"test123"}'

# 測試資料存取
curl -H "Authorization: <token>" \
  http://localhost:8090/api/collections/b2b_products/records
```

#### 6.2 效能基準測試
- API 回應時間測試
- 並發使用者測試
- 資料庫查詢效能測試

#### 6.3 監控告警設定驗證
- 確認 Prometheus 監控正常
- 驗證 Grafana 儀表板資料更新
- 測試告警規則觸發

### 步驟 7：上線確認 (T+2h)

#### 7.1 系統穩定運行確認
- 監控錯誤率 < 0.1%
- 監控回應時間 < 500ms
- 監控資料庫連線數正常

#### 7.2 使用者通知
- 發送系統恢復通知
- 更新系統狀態頁面
- 通知客服團隊遷移完成

#### 7.3 持續監控
- 24 小時內加強監控頻率
- 準備緊急應變計畫

## 回滾計畫

### 回滾觸發條件
1. 遷移後關鍵功能故障無法在 1 小時內修復
2. 資料遺失或損壞
3. 效能嚴重下降影響業務

### 回滾步驟
```bash
# 1. 停止 PostgreSQL 版 PocketBase
systemctl stop pocketbase

# 2. 恢復 SQLite 備份
cd /path/to/pb_data
cp data.db.migration_final.<timestamp> data.db

# 3. 恢復原環境變數配置
cat > /etc/pocketbase/.env << EOF
PB_DB_TYPE=sqlite
PB_DB_FILE=/path/to/pb_data/data.db
EOF

# 4. 重新啟動服務
systemctl start pocketbase

# 5. 驗證回滾成功
curl -f http://localhost:8090/api/health
```

### 回滾時程
- **決策時間**：15 分鐘
- **執行時間**：10 分鐘
- **驗證時間**：15 分鐘
- **總回滾時間**：40 分鐘

## 風險管理

### 已識別風險與應對措施
| 風險 | 影響 | 機率 | 應對措施 |
|------|------|------|----------|
| 遷移過程中斷 | 高 | 低 | 1. 準備備用網路連線 2. 監控遷移進度，中斷可重試 |
| 資料不一致 | 高 | 中 | 1. 遷移前完整性檢查 2. 遷移後資料驗證腳本 |
| 效能下降 | 中 | 低 | 1. 事前效能測試 2. 準備查詢優化方案 |
| 回滾失敗 | 高 | 低 | 1. 多重備份 2. 回滾演練測試 |

### 溝通計畫
| 對象 | 溝通內容 | 溝通時間 | 溝通方式 |
|------|----------|----------|----------|
| 內部團隊 | 遷移時程、角色分工 | T-24h, T-2h, T+0 | 團隊會議、Slack |
| 使用者 | 停機通知、服務恢復 | T-24h, T+2h | 系統公告、電子郵件 |
| 管理層 | 遷移進度、風險報告 | T-24h, T+2h | 進度報告會議 |

## 遷移團隊

### 角色與責任
| 角色 | 負責人 | 職責 |
|------|--------|------|
| 專案經理 | | 整體時程管理與協調 |
| 系統管理員 | | 伺服器準備與網路配置 |
| 資料庫管理員 | | 遷移執行與資料驗證 |
| 開發團隊 | | 功能測試與問題修復 |
| QA 團隊 | | 遷移後驗證測試 |

## 附錄

### 附錄 A：遷移檢查清單
- [ ] 完成生產環境 PostgreSQL 伺服器準備
- [ ] 完成網路與防火牆配置測試
- [ ] 完成 SQLite 完整備份並驗證
- [ ] 完成遷移腳本測試於預備環境
- [ ] 完成使用者通知發送
- [ ] 完成系統健康檢查
- [ ] 完成最終 SQLite 備份
- [ ] 完成 pgloader 遷移執行
- [ ] 完成資料完整性驗證
- [ ] 完成 PocketBase 配置更新
- [ ] 完成服務啟動與基本測試
- [ ] 完成完整功能驗證測試
- [ ] 完成效能基準測試
- [ ] 完成監控告警驗證
- [ ] 完成使用者恢復通知

### 附錄 B：緊急聯絡清單
| 角色 | 姓名 | 電話 | 電子郵件 |
|------|------|------|----------|
| 專案經理 | | | |
| 系統管理員 | | | |
| 開發負責人 | | | |
| 客服主管 | | | |

### 附錄 C：參考文件
1. [Phase 8 PostgreSQL 遷移指南](../postgres-migration-guide.md)
2. [pgloader 官方文件](https://pgloader.readthedocs.io/)
3. [PocketBase PostgreSQL 配置](https://pocketbase.io/docs/going-to-production/)

---

**文件版本**: 1.0  
**建立日期**: 2026-02-19  
**下次審閱**: 遷移執行前 7 天