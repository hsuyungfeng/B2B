# B2BC 平台營運手冊

## 概述
本文件提供 B2BC 平台的日常營運指南，涵蓋系統監控、維護程序、故障排除等內容。

## 系統架構概覽

### 元件說明
```
┌─────────────────────────────────────────────────────────────┐
│                    B2BC 平台營運架構                           │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐       │
│  │   前端層     │  │   應用層     │  │   資料層     │       │
│  │ • 管理後台   │  │ • API 伺服器 │  │ • PostgreSQL │       │
│  │ • 行動應用   │  │ • 背景任務   │  │ • Redis      │       │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘       │
│         │                │                │                │
│  ┌──────┴────────────────┴────────────────┴──────┐       │
│  │                監控與日誌層                       │       │
│  │ • Prometheus (指標收集)                         │       │
│  │ • Grafana (視覺化)                              │       │
│  │ • Loki (日誌收集)                               │       │
│  └─────────────────────────────────────────────────┘       │
│                                                             │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐       │
│  │   儲存層     │  │   網路層     │  │   安全層     │       │
│  │ • 物件儲存   │  │ • 負載平衡   │  │ • 防火牆     │       │
│  │ • 備份儲存   │  │ • CDN       │  │ • WAF       │       │
│  └─────────────┘  └─────────────┘  └─────────────┘       │
└─────────────────────────────────────────────────────────────┘
```

### 服務埠號對照
| 服務 | 埠號 | 協定 | 用途 |
|------|------|------|------|
| API 伺服器 | 3000 | HTTP | 主要 API 服務 |
| 管理後台 | 80 | HTTP | 網頁管理介面 |
| PostgreSQL | 5432 | TCP | 資料庫服務 |
| Redis | 6379 | TCP | 快取服務 |
| Prometheus | 9090 | HTTP | 指標收集 |
| Grafana | 3000 | HTTP | 監控儀表板 |

## 日常監控

### 監控儀表板
```markdown
## 主要監控儀表板

### 1. 系統健康儀表板
URL: https://grafana.b2bc-platform.com/d/system-health
監控項目:
- CPU 使用率 (< 80%)
- 記憶體使用率 (< 85%)
- 磁碟使用率 (< 90%)
- 網路流量

### 2. 應用效能儀表板
URL: https://grafana.b2bc-platform.com/d/app-performance
監控項目:
- API 回應時間 (< 1秒)
- 錯誤率 (< 1%)
- 請求率 (RPS)
- 資料庫查詢時間

### 3. 業務指標儀表板
URL: https://grafana.b2bc-platform.com/d/business-metrics
監控項目:
- 使用者註冊數
- 訂單成交量
- 交易金額
- 活躍使用者數
```

### 關鍵指標閾值
```yaml
監控告警閾值:
  cpu_usage:
    warning: 80%
    critical: 90%
  
  memory_usage:
    warning: 85%
    critical: 95%
  
  disk_usage:
    warning: 85%
    critical: 95%
  
  api_response_time:
    warning: 1秒
    critical: 3秒
  
  error_rate:
    warning: 1%
    critical: 5%
  
  database_connections:
    warning: 80%
    critical: 95%
```

## 日常維護程序

### 每日檢查清單
```bash
#!/bin/bash
# daily-check.sh

echo "=== B2BC 平台每日檢查 ==="
echo "檢查時間: $(date)"

# 1. 檢查服務狀態
echo "1. 檢查 Docker 服務狀態..."
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

# 2. 檢查系統資源
echo "2. 檢查系統資源使用..."
docker stats --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}"

# 3. 檢查資料庫連線
echo "3. 檢查資料庫連線..."
docker exec b2bc-postgres-primary pg_isready -U b2bc_prod_user

# 4. 檢查備份狀態
echo "4. 檢查備份狀態..."
ls -lh /backups/ | tail -5

# 5. 檢查日誌錯誤
echo "5. 檢查錯誤日誌..."
docker logs b2bc-api-prod --tail 20 | grep -i "error\|exception\|failed"

echo "每日檢查完成"
```

### 每週維護任務
```markdown
## 每週維護任務清單

### 星期一: 系統更新
- [ ] 檢查系統更新
- [ ] 備份重要設定
- [ ] 執行安全性掃描

### 星期二: 資料庫維護
- [ ] 執行資料庫備份
- [ ] 清理舊日誌
- [ ] 執行資料庫優化 (VACUUM ANALYZE)

### 星期三: 應用程式維護
- [ ] 檢查應用程式日誌
- [ ] 清理暫存檔案
- [ ] 驗證備份還原

### 星期四: 監控系統維護
- [ ] 檢查監控告警規則
- [ ] 更新監控儀表板
- [ ] 清理舊監控資料

### 星期五: 安全檢查
- [ ] 檢查安全日誌
- [ ] 驗證防火牆規則
- [ ] 更新安全憑證
```

### 每月維護任務
```markdown
## 每月維護任務清單

### 容量規劃
- [ ] 分析系統使用趨勢
- [ ] 預測未來容量需求
- [ ] 規劃擴充方案

### 效能優化
- [ ] 分析效能瓶頸
- [ ] 優化資料庫查詢
- [ ] 調整系統參數

### 安全審計
- [ ] 檢查使用者權限
- [ ] 審計存取日誌
- [ ] 更新安全政策

### 備份驗證
- [ ] 測試備份還原程序
- [ ] 驗證備份完整性
- [ ] 更新備份策略
```

## 備份與恢復

### 備份策略
```yaml
備份計畫:
  資料庫備份:
    頻率: 每日完整備份
    保留: 30天
    位置: /backups/database/
  
  應用程式備份:
    頻率: 每週
    保留: 4週
    位置: /backups/application/
  
  設定檔備份:
    頻率: 每日
    保留: 90天
    位置: /backups/config/
  
  日誌備份:
    頻率: 每日
    保留: 7天
    位置: /backups/logs/
```

### 備份指令碼
```bash
#!/bin/bash
# backup-script.sh

BACKUP_DIR="/backups"
DATE=$(date +%Y%m%d)

echo "開始備份: $(date)"

# 1. 資料庫備份
echo "備份資料庫..."
docker exec b2bc-postgres-primary pg_dump -U b2bc_prod_user b2bc_prod > \
  "$BACKUP_DIR/database/db-$DATE.sql"

# 2. 壓縮備份檔案
echo "壓縮備份檔案..."
gzip "$BACKUP_DIR/database/db-$DATE.sql"

# 3. 備份設定檔
echo "備份設定檔..."
tar -czf "$BACKUP_DIR/config/config-$DATE.tar.gz" \
  docker-compose.prod.yml \
  .env.production \
  monitoring/

# 4. 清理舊備份
echo "清理舊備份..."
find "$BACKUP_DIR/database" -name "*.sql.gz" -mtime +30 -delete
find "$BACKUP_DIR/config" -name "*.tar.gz" -mtime +90 -delete

echo "備份完成: $(date)"
```

### 恢復程序
```markdown
## 資料恢復程序

### 情況 1: 資料庫損壞
1. 停止應用服務
   ```bash
   docker-compose -f docker-compose.prod.yml stop api-server admin-web
   ```

2. 恢復資料庫
   ```bash
   # 解壓縮備份檔案
   gunzip /backups/database/db-20250301.sql.gz
   
   # 恢復資料庫
   docker exec -i b2bc-postgres-primary psql -U b2bc_prod_user b2bc_prod < \
     /backups/database/db-20250301.sql
   ```

3. 重啟應用服務
   ```bash
   docker-compose -f docker-compose.prod.yml start api-server admin-web
   ```

### 情況 2: 應用程式損壞
1. 從備份恢復設定檔
   ```bash
   tar -xzf /backups/config/config-20250301.tar.gz -C /
   ```

2. 重新部署應用
   ```bash
   docker-compose -f docker-compose.prod.yml up -d --force-recreate
   ```

### 情況 3: 完整系統恢復
1. 準備新伺服器
2. 安裝必要軟體
3. 恢復所有備份
4. 啟動所有服務
```

## 故障排除

### 常見問題與解決方案
```markdown
## 問題 1: API 伺服器無法啟動

### 症狀
- Docker 容器啟動失敗
- 日誌顯示連線錯誤
- 服務狀態為 Exited

### 可能原因
1. 資料庫連線失敗
2. 環境變數設定錯誤
3. 端口衝突

### 解決步驟
1. 檢查日誌
   ```bash
   docker logs b2bc-api-prod
   ```

2. 檢查資料庫連線
   ```bash
   docker exec b2bc-postgres-primary pg_isready
   ```

3. 檢查環境變數
   ```bash
   docker exec b2bc-api-prod printenv | grep DB_
   ```

4. 重新啟動服務
   ```bash
   docker-compose -f docker-compose.prod.yml restart api-server
   ```

## 問題 2: 資料庫效能下降

### 症狀
- 查詢回應緩慢
- 連線數過高
- CPU 使用率飆升

### 可能原因
1. 缺少索引
2. 查詢語法不佳
3. 資料量過大

### 解決步驟
1. 檢查慢查詢
   ```sql
   SELECT query, calls, total_time, mean_time
   FROM pg_stat_statements
   ORDER BY mean_time DESC
   LIMIT 10;
   ```

2. 分析查詢計畫
   ```sql
   EXPLAIN ANALYZE SELECT * FROM users WHERE email = 'test@example.com';
   ```

3. 建立必要索引
   ```sql
   CREATE INDEX idx_users_email ON users(email);
   ```

4. 優化查詢語法

## 問題 3: 記憶體不足

### 症狀
- 系統回應緩慢
- 服務自動重啟
- 記憶體使用率接近 100%

### 可能原因
1. 記憶體洩漏
2. 快取設定不當
3. 同時連線數過多

### 解決步驟
1. 檢查記憶體使用
   ```bash
   docker stats --no-stream
   ```

2. 調整記憶體限制
   ```yaml
   # docker-compose.prod.yml
   api-server:
     deploy:
       resources:
         limits:
           memory: 2G
   ```

3. 優化應用程式設定
4. 增加系統記憶體
```

### 診斷工具
```bash
#!/bin/bash
# diagnose-system.sh

echo "=== 系統診斷工具 ==="

# 1. 系統資源
echo "1. 系統資源狀態:"
free -h
df -h

# 2. 網路連線
echo "2. 網路連線狀態:"
netstat -tulpn | grep -E "(3000|5432|6379)"

# 3. 程序狀態
echo "3. 程序狀態:"
ps aux | grep -E "(node|postgres|redis)" | head -10

# 4. 日誌檢查
echo "4. 最近錯誤日誌:"
journalctl -u docker --since "1 hour ago" | grep -i error | tail -5

# 5. 服務健康檢查
echo "5. 服務健康檢查:"
curl -s http://localhost:3000/health || echo "API 服務異常"
docker exec b2bc-postgres-primary pg_isready || echo "資料庫異常"

echo "診斷完成"
```

## 安全管理

### 存取控制
```markdown
## 存取權限管理

### 管理員帳號
- 總管理員: 2人 (備援機制)
- 系統管理員: 3人
- 開發人員: 5人

### 權限分級
1. **超級管理員**
   - 所有系統功能
   - 使用者管理
   - 系統設定

2. **系統管理員**
   - 日常維護
   - 監控查看
   - 備份管理

3. **開發人員**
   - 應用程式部署
   - 日誌查看
   - 測試環境管理

### 存取記錄
- 所有管理操作記錄日誌
- 定期審計存取記錄
- 異常存取立即告警
```

### 安全更新
```bash
#!/bin/bash
# security-update.sh

echo "=== 安全更新程序 ==="

# 1. 備份當前系統
echo "1. 執行系統備份..."
./backup-script.sh

# 2. 檢查安全更新
echo "2. 檢查安全更新..."
apt update
apt list --upgradable | grep -i security

# 3. 應用安全更新
echo "3. 應用安全更新..."
apt upgrade -y --only-upgrade security

# 4. 重啟受影響服務
echo "4. 重啟服務..."
docker-compose -f docker-compose.prod.yml restart

# 5. 驗證更新
echo "5. 驗證更新..."
./daily-check.sh

echo "安全更新完成"
```

## 效能調優

### 資料庫調優
```sql
-- 資料庫效能調優指令

-- 1. 檢查資料庫狀態
SELECT * FROM pg_stat_database WHERE datname = 'b2bc_prod';

-- 2. 檢查表格大小
SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) 
FROM pg_tables 
WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- 3. 檢查索引使用情況
SELECT schemaname, tablename, indexname, idx_scan, idx_tup_read, idx_tup_fetch
FROM pg_stat_user_indexes
ORDER BY idx_scan;

-- 4. 執行維護
VACUUM ANALYZE;
REINDEX DATABASE b2bc_prod;
```

### 應用程式調優
```yaml
# 應用程式調優設定

# 1. Node.js 記憶體設定
NODE_OPTIONS: "--max-old-space-size=2048"

# 2. 連線池設定
database:
  poolSize: 20
  maxQueryExecutionTime: 10000

# 3. Redis 快取設定
redis:
  ttl: 3600  # 1小時
  maxMemory: 1gb
  evictionPolicy: allkeys-lru

# 4. API 速率限制
rateLimit:
  windowMs: 60000  # 1分鐘
  max: 100  # 最大請求數
```

## 擴充規劃

### 垂直擴充
```markdown
## 垂直擴充方案

### 階段 1: 基本配置
- CPU: 4核心
- 記憶體: 8GB
- 儲存: 100GB SSD
- 預估使用者: 1,000人

### 階段 2: 成長配置
- CPU: 8核心
- 記憶體: 16GB
- 儲存: 200GB SSD
- 預估使用者: 5,000人

### 階段 3: 大型配置
- CPU: 16核心
- 記憶體: 32GB
- 儲存: 500GB SSD
- 預估使用者: 20,000人
```

### 水平擴充
```markdown
## 水平擴充方案

### 應用伺服器叢集
- 增加 API 伺服器實例
- 使用負載平衡器
- 設定會話共享

### 資料庫叢集
- 主從複製設定
- 讀寫分離
- 故障轉移

### 快取叢集
- Redis 主從複製
- 哨兵模式
- 叢集模式
```

## 聯絡與支援

### 支援層級
```yaml
支援層級:
  L1: 第一線支援
    負責: 客服團隊
    處理: 使用者問題、基本故障
    時限: 4小時內回應
  
  L2: 技術支援
    負責: 技術團隊
    處理: 系統問題、效能問題
    時限: 2小時內回應
  
  L3: 開發支援
    負責: 開發團隊
    處理: 程式錯誤、安全問題
    時限: 1小時內回應
  
  緊急支援:
    負責: 值班工程師
    處理: 系統中斷、安全事件
    時限: 15分鐘內回應
```

### 聯絡清單
```markdown
## 緊急聯絡清單

### 技術團隊
- **技術負責人**: 張大明
  - 電話: +886-912345678
  - 郵件: tech@b2bc-platform.com
  
- **系統管理員**: 李小華
  - 電話: +886-987654321
  - 郵件: admin@b2bc-platform.com

### 管理團隊
- **產品負責人**: 王小明
  - 電話: +886-923456789
  - 郵件: product@b2bc-platform.com
  
- **營運負責人**: 陳小美
  - 電話: +886-934567890
  - 郵件: operations@b2bc-platform.com

### 外部支援
- **雲端服務商**: AWS 支援
  - 電話: +886-2-8722-1000
  - 網站: https://aws.amazon.com/tw/contact-us/
  
- **資安通報**: TW-CERT
  - 電話: +886-2-2733-9922
  - 網站: https://www.cert.org.tw
```

## 附錄

### A. 常用指令參考
```bash
# 服務管理
docker-compose -f docker-compose.prod.yml ps          # 查看服務狀態
docker-compose -f docker-compose.prod.yml logs -f     # 查看日誌
docker-compose -f docker-compose.prod.yml restart     # 重啟服務
docker-compose -f docker-compose.prod.yml up -d       # 啟動服務
docker-compose -f docker-compose.prod.yml down        # 停止服務

# 資料庫操作
docker exec b2bc-postgres-primary psql -U b2bc_prod_user b2bc_prod  # 進入資料庫
docker exec b2bc-postgres-primary pg_dump -U b2bc_prod_user b2bc_prod > backup.sql  # 匯出資料

# 監控檢查
curl http://localhost:3000/health                     # 健康檢查
curl http://localhost:9090/api/v1/query?query=up      # Prometheus 查詢
docker exec b2bc-postgres-primary pg_isready          # 資料庫連線檢查

# 日誌管理
docker logs b2bc-api-prod --tail 100                  # 查看最後100行日誌
docker logs b2bc-api-prod --since 1h                  # 查看最近1小時日誌
docker logs b2bc-api-prod -f                          # 即時查看日誌
```

### B. 檢查清單模板
```markdown
## 系統上線檢查清單

### 技術檢查
- [ ] 所有服務正常運行
- [ ] 資料庫連線正常
- [ ] 監控系統正常
- [ ] 備份機制正常
- [ ] 安全設定完成

### 功能檢查
- [ ] 主要功能測試通過
- [ ] 效能測試達標
- [ ] 整合測試完成
- [ ] 使用者驗收通過

### 文件檢查
- [ ] 營運手冊完成
- [ ] 使用者手冊完成
- [ ] 故障排除指南完成
- [ ] 聯絡清單更新

### 團隊準備
- [ ] 營運團隊訓練完成
- [ ] 支援團隊準備完成
- [ ] 緊急應變程序確認
```

### C. 變更管理流程
```markdown
## 變更管理流程

### 1. 變更申請
- 填寫變更申請表
- 描述變更內容與影響
- 評估風險等級

### 2. 變更審核
- 技術團隊審核
- 業務團隊審核
- 安全團隊審核

### 3. 變更執行
- 選擇維護時段
- 執行備份程序
- 實施變更內容

### 4. 變更驗證
- 功能測試驗證
- 效能測試驗證
- 監控系統驗證

### 5. 變更記錄
- 更新變更記錄
- 更新相關文件
- 通知相關人員
```

## 附錄：生產環境監控與告警配置

### A. 監控系統架構
```
┌─────────────────────────────────────────────────────────┐
│                生產環境監控系統架構                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐   │
│  │  應用監控    │  │  系統監控    │  │  資料庫監控   │   │
│  │ • API 指標   │  │ • CPU/記憶體 │  │ • 連接數     │   │
│  │ • 回應時間   │  │ • 磁碟使用   │  │ • 查詢效能   │   │
│  │ • 錯誤率     │  │ • 網路流量   │  │ • 鎖定狀態   │   │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘   │
│         │                │                │            │
│  ┌──────┴────────────────┴────────────────┴──────┐   │
│  │              Prometheus (指標收集)               │   │
│  └────────────────────────┬───────────────────────┘   │
│                           │                            │
│  ┌────────────────────────┴───────────────────────┐   │
│  │              Alertmanager (告警管理)             │   │
│  └────────────────────────┬───────────────────────┘   │
│                           │                            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐   │
│  │  告警通知    │  │  視覺化     │  │  日誌分析    │   │
│  │ • Email     │  │ • Grafana   │  │ • Loki      │   │
│  │ • Slack     │  │ • 儀表板    │  │ • 查詢      │   │
│  │ • Webhook   │  │ • 報表      │  │ • 分析      │   │
│  └─────────────┘  └─────────────┘  └─────────────┘   │
└─────────────────────────────────────────────────────────┘
```

### B. 告警規則說明

#### 1. 系統資源告警
- **HighCPUUsage**: CPU 使用率 > 80% 持續 5 分鐘
- **HighMemoryUsage**: 記憶體使用率 > 85% 持續 5 分鐘  
- **HighDiskUsage**: 磁碟使用率 > 90% 持續 5 分鐘

#### 2. 服務可用性告警
- **APIServerDown**: API 伺服器離線超過 1 分鐘
- **RedisDown**: Redis 服務離線超過 1 分鐘
- **PostgreSQLDown**: PostgreSQL 離線超過 1 分鐘

#### 3. 應用效能告警
- **HighAPIErrorRate**: API 錯誤率 > 5% 持續 5 分鐘
- **HighAPILatency**: 95% API 請求延遲 > 1 秒持續 5 分鐘
- **HighDatabaseConnections**: 資料庫連接數 > 50 持續 5 分鐘

### C. 監控儀表板說明

#### 1. Production Overview 儀表板
- **系統健康狀態**: 顯示所有服務的運行狀態
- **CPU/記憶體使用率**: 即時系統資源監控
- **API 回應時間**: 95% 百分位數的 API 延遲
- **API 請求率**: 每秒請求數統計
- **資料庫連接數**: 活躍資料庫連接監控
- **Redis 記憶體使用**: Redis 快取使用情況
- **活躍告警**: 當前觸發的告警列表

#### 2. 存取方式
- **Grafana**: http://localhost:3001 (admin/${GRAFANA_PASSWORD})
- **Prometheus**: http://localhost:9090
- **Alertmanager**: http://localhost:9093

### D. 部署與維護指令

#### 1. 完整部署生產環境
```bash
# 授予執行權限
chmod +x deploy-production.sh

# 初始化生產環境配置
./deploy-production.sh init

# 建立 Docker 映像
./deploy-production.sh build

# 啟動生產環境
./deploy-production.sh start

# 或使用完整部署指令
./deploy-production.sh full-deploy
```

#### 2. 日常維護指令
```bash
# 檢查服務狀態
./deploy-production.sh status

# 查看日誌
./deploy-production.sh logs api-server
./deploy-production.sh logs postgres

# 備份資料庫
./deploy-production.sh backup

# 重啟服務
./deploy-production.sh restart

# 停止服務
./deploy-production.sh stop
```

#### 3. 環境變數配置
建立 `.env.production` 檔案：
```bash
# 從範本建立
cp .env.production.template .env.production

# 編輯環境變數
vi .env.production
```

必要環境變數：
- `DB_PASSWORD`: PostgreSQL 資料庫密碼
- `REDIS_PASSWORD`: Redis 密碼  
- `JWT_SECRET`: JWT 簽章密鑰 (至少 32 字元)
- `GRAFANA_PASSWORD`: Grafana 管理員密碼

### E. 故障排除指南

#### 1. 服務無法啟動
```bash
# 檢查 Docker 日誌
docker-compose -f docker-compose.production.yml logs

# 檢查容器狀態
docker-compose -f docker-compose.production.yml ps

# 檢查健康狀態
docker-compose -f docker-compose.production.yml ps --format "table {{.Name}}\t{{.Status}}"
```

#### 2. 資料庫連線問題
```bash
# 測試資料庫連線
docker-compose -f docker-compose.production.yml exec postgres \
  psql -U b2bc_admin -d b2bc_production -c "SELECT 1;"

# 檢查資料庫日誌
docker-compose -f docker-compose.production.yml logs postgres
```

#### 3. 監控系統問題
```bash
# 檢查 Prometheus 目標
curl http://localhost:9090/api/v1/targets

# 檢查告警規則
curl http://localhost:9090/api/v1/rules

# 檢查 Grafana 連線
curl http://localhost:3001/api/health
```

#### 4. 效能問題診斷
```bash
# 檢查 API 回應時間
curl -w "\n時間統計:\n總時間: %{time_total}s\n" http://localhost:3000/health

# 檢查資料庫效能
docker-compose -f docker-compose.production.yml exec postgres \
  psql -U b2bc_admin -d b2bc_production -c "SELECT * FROM pg_stat_activity;"
```

### F. 備份與恢復程序

#### 1. 定期備份排程
```bash
# 每日備份 (加入 crontab)
0 2 * * * cd /home/amd/DevSoft/B2BC && ./deploy-production.sh backup

# 手動備份
./deploy-production.sh backup
```

#### 2. 資料恢復程序
```bash
# 停止服務
./deploy-production.sh stop

# 恢復資料庫
gunzip -c backups/b2bc_production_20250301_020000.sql.gz | \
docker-compose -f docker-compose.production.yml exec -T postgres \
  psql -U b2bc_admin b2bc_production

# 啟動服務
./deploy-production.sh start
```

---

**文件版本**: v2.0  
**建立日期**: 2026-03-01  
**更新日期**: 2026-03-01  
**機密等級**: 內部使用  
**負責人**: OpenCode AI Assistant