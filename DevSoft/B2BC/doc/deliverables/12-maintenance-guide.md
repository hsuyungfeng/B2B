# Gemin 統購雲平台 - 維護與故障排除指南

## 📋 概述

本文檔提供 Gemin 統購雲平台的系統維護、監控和故障排除指南，適用於平台營運團隊和技術維護人員。

## 🗓️ 日常維護任務

### 1. 每日維護任務

#### 系統健康檢查 (每日 08:00)
```bash
# 登入伺服器
ssh admin@gemin-platform.com

# 檢查服務狀態
cd /opt/gemin-platform/backend
docker-compose -f docker-compose.production.yml ps

# 檢查系統資源
top -bn1 | head -20
free -h
df -h

# 檢查日誌錯誤
tail -50 backend/nginx_logs/error.log | grep -E "error|fail|critical" | head -10
```

#### 備份檢查 (每日 09:00)
```bash
# 檢查備份是否成功
ls -lh backend/backups/$(date +%Y-%m-%d)*

# 檢查備份檔案大小
du -sh backend/backups/$(date +%Y-%m-%d)*

# 驗證備份完整性 (範例)
docker-compose -f docker-compose.production.yml exec postgres \
  pg_restore --list backend/backups/$(date +%Y-%m-%d)/postgres_backup.dump | head -5
```

### 2. 每週維護任務

#### 週報表生成 (每週一 10:00)
```bash
# 生成上週銷售報表
cd /opt/gemin-platform/backend
python3 generate_weekly_report.py --week $(date -d "7 days ago" +%Y-%m-%d)

# 發送報表郵件
python3 send_reports.py --type weekly --recipients "team@gemin-platform.com"
```

#### 系統清理 (每週日 02:00)
```bash
# 清理舊日誌檔案 (保留30天)
find backend/nginx_logs -name "*.log" -mtime +30 -delete
find backend/pb_data/logs -name "*.log" -mtime +30 -delete

# 清理舊備份 (保留30天)
find backend/backups -type d -mtime +30 -exec rm -rf {} \;

# 清理 Docker 快取
docker system prune -f --filter "until=168h"
```

### 3. 每月維護任務

#### 安全更新 (每月第一個週一)
```bash
# 系統安全更新
sudo apt update
sudo apt upgrade --security -y

# Docker 映像更新
docker-compose -f docker-compose.production.yml pull
docker-compose -f docker-compose.production.yml up -d

# 重新啟動服務
docker-compose -f docker-compose.production.yml restart
```

#### 性能優化 (每月評估)
```bash
# 分析 PostgreSQL 性能
docker-compose -f docker-compose.production.yml exec postgres \
  psql -U gemin -d gemin -c "SELECT * FROM pg_stat_statements ORDER BY total_time DESC LIMIT 10;"

# 檢查索引使用情況
docker-compose -f docker-compose.production.yml exec postgres \
  psql -U gemin -d gemin -c "SELECT schemaname, tablename, indexname FROM pg_indexes WHERE schemaname = 'gemin_platform';"
```

## 📊 系統監控

### 1. 關鍵指標監控

#### 必須監控的指標
| 指標 | 正常範圍 | 警戒值 | 緊急值 | 監測工具 |
|------|----------|--------|--------|----------|
| CPU 使用率 | < 70% | 70-85% | > 85% | Prometheus |
| 記憶體使用率 | < 80% | 80-90% | > 90% | Prometheus |
| 磁碟使用率 | < 75% | 75-85% | > 85% | Prometheus |
| 網路連線數 | < 1000 | 1000-2000 | > 2000 | Netdata |
| API 回應時間 (p95) | < 200ms | 200-500ms | > 500ms | Grafana |
| 資料庫連線數 | < 100 | 100-150 | > 150 | PostgreSQL |
| 錯誤率 (5xx) | < 1% | 1-5% | > 5% | Nginx |

#### 監控儀表板設定
```yaml
# Prometheus 設定範例 (prometheus.yml)
scrape_configs:
  - job_name: 'gemin-platform'
    static_configs:
      - targets: ['localhost:9090']
    metrics_path: '/metrics'
    
  - job_name: 'nginx'
    static_configs:
      - targets: ['localhost:9113']
      
  - job_name: 'postgres'
    static_configs:
      - targets: ['localhost:9187']
```

### 2. 日誌監控

#### 關鍵日誌路徑
```
/opt/gemin-platform/backend/nginx_logs/
├── access.log    # Nginx 存取日誌
├── error.log     # Nginx 錯誤日誌
└── ssl.log       # SSL 連線日誌

/opt/gemin-platform/backend/pb_data/logs/
├── pocketbase.log    # PocketBase 應用日誌
└── hooks.log         # Hooks 執行日誌

/var/log/docker/
└── *.log            # Docker 容器日誌
```

#### 日誌監控規則
```bash
# 即時監控錯誤日誌
tail -f backend/nginx_logs/error.log | grep -E "50[0-9]|40[0-9]|error"

# 監控慢查詢
tail -f backend/pb_data/logs/pocketbase.log | grep -E "slow|timeout"

# 監控認證失敗
tail -f backend/nginx_logs/access.log | grep "401\|403"
```

### 3. 警報設定

#### 必須設定的警報
```yaml
# Alertmanager 設定範例
groups:
  - name: gemin-critical
    rules:
      - alert: HighErrorRate
        expr: rate(nginx_http_requests_total{status=~"5.."}[5m]) / rate(nginx_http_requests_total[5m]) > 0.05
        for: 2m
        labels:
          severity: critical
        annotations:
          summary: "高錯誤率警報"
          description: "5xx錯誤率超過5%，當前值 {{ $value }}"
          
      - alert: DatabaseDown
        expr: pg_up == 0
        for: 1m
        labels:
          severity: critical
        annotations:
          summary: "資料庫離線"
          description: "PostgreSQL 服務已離線"
```

#### 警報通知管道
- **Email**: 發送至團隊郵件列表
- **Slack**: 即時通知技術頻道  
- **SMS**: 緊急情況簡訊通知
- **電話**: 關鍵服務中斷自動撥號

## 🔧 故障排除手冊

### 1. 服務無法啟動

#### 症狀
- `docker-compose up -d` 失敗
- 服務啟動後立即停止
- 日誌顯示啟動錯誤

#### 診斷步驟
```bash
# 1. 檢查 Docker 服務狀態
sudo systemctl status docker

# 2. 檢查日誌
docker-compose -f docker-compose.production.yml logs --tail=100

# 3. 檢查端口衝突
sudo netstat -tulpn | grep -E ":80|:443|:8090|:5432"

# 4. 檢查配置檔案
cd /opt/gemin-platform/backend
./test-nginx-config.sh
cat .env.production | grep -v PASSWORD
```

#### 常見問題與解決方案

**問題1: 端口已被佔用**
```bash
# 找出佔用端口的程序
sudo lsof -i :80
sudo lsof -i :443

# 停止衝突程序或修改配置
# 修改 docker-compose.production.yml 中的端口映射
```

**問題2: 環境變數缺失**
```bash
# 檢查必要環境變數
grep -E "PB_ENCRYPTION_KEY|POSTGRES_PASSWORD|DOMAIN" .env.production

# 重新生成缺失的變數
echo "PB_ENCRYPTION_KEY=$(openssl rand -base64 32)" >> .env.production
echo "POSTGRES_PASSWORD=$(openssl rand -base64 16)" >> .env.production
```

**問題3: 檔案權限錯誤**
```bash
# 檢查關鍵目錄權限
ls -la backend/pb_data/
ls -la backend/ssl/

# 修正權限
sudo chown -R 1000:1000 backend/pb_data/
sudo chmod 644 backend/ssl/*.pem
```

### 2. HTTPS 憑證問題

#### 症狀
- 瀏覽器顯示「不安全」
- SSL 憑證錯誤
- 混合內容警告

#### 診斷步驟
```bash
# 1. 檢查憑證檔案
ls -la backend/ssl/
openssl x509 -in backend/ssl/cert.pem -noout -text | head -20

# 2. 測試 SSL 連線
openssl s_client -connect gemin-platform.com:443 -servername gemin-platform.com

# 3. 檢查 Nginx 配置
docker-compose -f docker-compose.production.yml exec nginx nginx -t

# 4. 檢查憑證到期日
openssl x509 -in backend/ssl/cert.pem -noout -dates
```

#### 常見問題與解決方案

**問題1: 憑證到期**
```bash
# 更新 Let's Encrypt 憑證
sudo certbot renew --force-renewal

# 重新啟動 Nginx
docker-compose -f docker-compose.production.yml restart nginx
```

**問題2: 憑證鏈不完整**
```bash
# 下載完整憑證鏈
sudo cp /etc/letsencrypt/live/gemin-platform.com/fullchain.pem backend/ssl/cert.pem
sudo cp /etc/letsencrypt/live/gemin-platform.com/privkey.pem backend/ssl/key.pem

# 重新啟動服務
docker-compose -f docker-compose.production.yml restart nginx
```

**問題3: 域名不匹配**
```bash
# 檢查 Nginx 配置中的域名
grep server_name backend/nginx-https.conf

# 更新配置後重新載入
docker-compose -f docker-compose.production.yml exec nginx nginx -s reload
```

### 3. 資料庫問題

#### 症狀
- API 返回資料庫錯誤
- 查詢緩慢或逾時
- 連線數過多

#### 診斷步驟
```bash
# 1. 檢查 PostgreSQL 狀態
docker-compose -f docker-compose.production.yml ps postgres
docker-compose -f docker-compose.production.yml logs postgres --tail=50

# 2. 測試資料庫連線
docker-compose -f docker-compose.production.yml exec postgres \
  psql -U gemin -d gemin -c "SELECT 1;"

# 3. 檢查資料庫大小
docker-compose -f docker-compose.production.yml exec postgres \
  psql -U gemin -d gemin -c "SELECT pg_database_size('gemin');"

# 4. 檢查活動連線
docker-compose -f docker-compose.production.yml exec postgres \
  psql -U gemin -d gemin -c "SELECT count(*) FROM pg_stat_activity WHERE state != 'idle';"
```

#### 常見問題與解決方案

**問題1: 連線數過多**
```sql
-- 查看連線詳細資訊
SELECT pid, usename, application_name, client_addr, state, query 
FROM pg_stat_activity 
WHERE state != 'idle'
ORDER BY query_start;

-- 終止 idle 連線
SELECT pg_terminate_backend(pid) 
FROM pg_stat_activity 
WHERE state = 'idle' AND pid <> pg_backend_pid();
```

**問題2: 查詢緩慢**
```sql
-- 啟用慢查詢日誌
ALTER SYSTEM SET log_min_duration_statement = '1000';
SELECT pg_reload_conf();

-- 分析慢查詢
EXPLAIN ANALYZE [你的慢查詢];
```

**問題3: 磁碟空間不足**
```bash
# 檢查資料庫大小
docker-compose -f docker-compose.production.yml exec postgres \
  psql -U gemin -d gemin -c "
    SELECT schemaname, tablename, 
           pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
    FROM pg_tables
    WHERE schemaname = 'gemin_platform'
    ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
  "
```

### 4. PocketBase 問題

#### 症狀
- API 回應錯誤
- 認證失敗
- 即時訂閱中斷

#### 診斷步驟
```bash
# 1. 檢查 PocketBase 日誌
docker-compose -f docker-compose.production.yml logs pocketbase --tail=100

# 2. 檢查資料目錄
ls -la backend/pb_data/
du -sh backend/pb_data/

# 3. 測試 API 端點
curl -I http://localhost:8090/api/health
curl -H "Authorization: {token}" http://localhost:8090/api/collections/b2b_products/records

# 4. 檢查 Hooks 錯誤
grep -r "error\|panic" backend/pb_migrations/ || echo "No errors found"
```

#### 常見問題與解決方案

**問題1: 加密金鑰錯誤**
```bash
# 重新設定加密金鑰
echo "PB_ENCRYPTION_KEY=$(openssl rand -base64 32)" > .env.production

# 重新啟動服務
docker-compose -f docker-compose.production.yml down
docker-compose -f docker-compose.production.yml up -d
```

**問題2: 資料庫遷移失敗**
```bash
# 檢查遷移狀態
docker-compose -f docker-compose.production.yml exec pocketbase \
  /pb/pocketbase migrate status

# 執行遷移
docker-compose -f docker-compose.production.yml exec pocketbase \
  /pb/pocketbase migrate up

# 如有錯誤，手動執行 SQL
docker-compose -f docker-compose.production.yml exec postgres \
  psql -U gemin -d gemin -f /path/to/fix.sql
```

**問題3: 檔案權限問題**
```bash
# 修正檔案權限
sudo chown -R 1000:1000 backend/pb_data/
sudo chmod -R 755 backend/pb_data/

# 重新啟動服務
docker-compose -f docker-compose.production.yml restart pocketbase
```

### 5. Nginx 問題

#### 症狀
- 502 Bad Gateway
- 404 Not Found
- 413 Request Entity Too Large

#### 診斷步驟
```bash
# 1. 檢查 Nginx 配置
docker-compose -f docker-compose.production.yml exec nginx nginx -t

# 2. 檢查錯誤日誌
tail -f backend/nginx_logs/error.log

# 3. 檢查存取日誌
tail -f backend/nginx_logs/access.log | grep -E "50[0-9]|40[0-9]"

# 4. 測試後端連線
curl -I http://localhost:8090/api/health
```

#### 常見問題與解決方案

**問題1: 502 Bad Gateway**
```bash
# 檢查後端服務是否運行
docker-compose -f docker-compose.production.yml ps pocketbase

# 檢查網路連線
docker-compose -f docker-compose.production.yml exec nginx curl -I http://pocketbase:8090

# 增加代理逾時時間
# 編輯 nginx-https.conf 中的 proxy_read_timeout
```

**問題2: 413 Request Entity Too Large**
```nginx
# 增加 client_max_body_size
client_max_body_size 100M;
```

**問題3: 緩衝區不足**
```nginx
# 增加緩衝區大小
proxy_buffer_size 128k;
proxy_buffers 4 256k;
proxy_busy_buffers_size 256k;
```

### 6. 性能問題

#### 症狀
- 頁面載入緩慢
- API 回應時間長
- 高 CPU/記憶體使用率

#### 診斷步驟
```bash
# 1. 系統資源檢查
htop
iotop -o

# 2. 網路檢查
iftop
nethogs

# 3. 資料庫性能分析
docker-compose -f docker-compose.production.yml exec postgres \
  psql -U gemin -d gemin -c "SELECT * FROM pg_stat_statements ORDER BY total_time DESC LIMIT 10;"

# 4. 慢請求分析
tail -f backend/nginx_logs/access.log | awk '{print $NF}' | sort -n | tail -10
```

#### 性能優化建議

**資料庫優化：**
```sql
-- 建立索引
CREATE INDEX idx_b2b_orders_status ON b2b_orders(status);
CREATE INDEX idx_b2c_products_leader_status ON b2c_products(leader_id, status);

-- 定期 vacuum 和 analyze
VACUUM ANALYZE;
```

**Nginx 優化：**
```nginx
# 啟用 Gzip 壓縮
gzip on;
gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

# 啟用快取
proxy_cache_path /var/cache/nginx levels=1:2 keys_zone=api_cache:10m inactive=60m;
```

**應用層優化：**
- 實現查詢結果快取
- 使用分頁減少資料傳輸
- 非同步處理耗時操作

## 🔄 備份與恢復

### 1. 備份策略

#### 完整備份腳本
```bash
#!/bin/bash
# backup.sh

BACKUP_DIR="/opt/gemin-platform/backend/backups/$(date +%Y-%m-%d)"
mkdir -p $BACKUP_DIR

# 1. PostgreSQL 資料庫備份
docker-compose -f docker-compose.production.yml exec -T postgres \
  pg_dump -U gemin -d gemin -F c > $BACKUP_DIR/postgres_backup.dump

# 2. PocketBase 資料備份
tar -czf $BACKUP_DIR/pb_data.tar.gz backend/pb_data/

# 3. SSL 憑證備份
cp -r backend/ssl $BACKUP_DIR/

# 4. 配置檔案備份
cp backend/.env.production $BACKUP_DIR/
cp backend/nginx-https.conf $BACKUP_DIR/
cp backend/docker-compose.production.yml $BACKUP_DIR/

# 5. 生成備份報告
echo "備份完成於 $(date)" > $BACKUP_DIR/backup_report.txt
du -sh $BACKUP_DIR/* >> $BACKUP_DIR/backup_report.txt
```

#### 備份排程
```cron
# 每日完整備份
0 2 * * * /opt/gemin-platform/backend/backup.sh >> /opt/gemin-platform/backend/backup.log 2>&1

# 每小時增量備份 (WAL)
0 * * * * docker-compose -f /opt/gemin-platform/backend/docker-compose.production.yml exec postgres pg_basebackup -D /backup/incremental/$(date +\%Y-\%m-\%d-\%H)
```

### 2. 恢復程序

#### 完整系統恢復
```bash
#!/bin/bash
# restore.sh

RESTORE_DATE="2026-02-20"
BACKUP_DIR="/opt/gemin-platform/backend/backups/$RESTORE_DATE"

# 1. 停止服務
cd /opt/gemin-platform/backend
docker-compose -f docker-compose.production.yml down

# 2. 恢復 PostgreSQL
docker-compose -f docker-compose.production.yml exec -T postgres \
  pg_restore -U gemin -d gemin -c $BACKUP_DIR/postgres_backup.dump

# 3. 恢復 PocketBase 資料
rm -rf backend/pb_data
tar -xzf $BACKUP_DIR/pb_data.tar.gz

# 4. 恢復 SSL 憑證
cp -r $BACKUP_DIR/ssl backend/

# 5. 啟動服務
docker-compose -f docker-compose.production.yml up -d

echo "系統恢復完成"
```

#### 部分恢復選項
- **僅恢復資料庫**: 使用 `pg_restore` 單獨恢復
- **僅恢復檔案**: 解壓縮特定備份檔案
- **時間點恢復**: 使用 WAL 日誌進行時間點恢復

### 3. 災難恢復演練

#### 季度演練步驟
1. **準備測試環境**: 建立獨立的測試伺服器
2. **執行恢復測試**: 使用最近的備份進行恢復
3. **驗證系統功能**: 測試關鍵業務流程
4. **記錄恢復時間**: 測量 RTO (Recovery Time Objective)
5. **評估資料完整性**: 驗證 RPO (Recovery Point Objective)
6. **改進恢復流程**: 根據演練結果優化

## 🔒 安全維護

### 1. 安全更新

#### 定期安全檢查
```bash
# 檢查系統漏洞
sudo apt update
sudo apt list --upgradable

# 檢查 Docker 漏洞
docker scan gemin-pocketbase

# 檢查相依套件漏洞
cd /opt/gemin-platform
npm audit
```

#### 安全更新排程
- **作業系統**: 每月第一個週一
- **Docker 映像**: 每月第二個週一
- **應用程式**: 每季或安全公告發布時
- **憑證**: Let's Encrypt 自動更新

### 2. 存取控制

#### 最小權限原則
```bash
# 檢查檔案權限
find /opt/gemin-platform -type f -perm /o+w -ls

# 檢查服務帳號
docker-compose -f docker-compose.production.yml config | grep user

# 檢查 SSH 存取
sudo cat /etc/ssh/sshd_config | grep -E "PermitRoot|PasswordAuthentication"
```

#### 存取日誌審計
```bash
# 檢查異常登入
sudo last -f /var/log/wtmp | grep -E "fail|error"

# 檢查 sudo 使用記錄
sudo cat /var/log/auth.log | grep sudo

# 檢查檔案存取記錄
sudo auditctl -l
```

### 3. 網路安全

#### 防火牆配置
```bash
# UFW 防火牆設定
sudo ufw status verbose
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw default deny incoming
sudo ufw default allow outgoing
```

#### 入侵檢測
```bash
# 安裝 fail2ban
sudo apt install fail2ban

# 設定 Nginx 保護
sudo cp /etc/fail2ban/jail.conf /etc/fail2ban/jail.local
sudo nano /etc/fail2ban/jail.local

# 重啟服務
sudo systemctl restart fail2ban
```

## 📈 容量規劃

### 1. 資源監控與擴展

#### 擴展觸發條件
| 資源 | 監控指標 | 擴展閾值 | 擴展動作 |
|------|----------|----------|----------|
| CPU | 使用率 > 70% 持續30分鐘 | 80% | 增加 CPU 核心 |
| 記憶體 | 使用率 > 80% 持續30分鐘 | 85% | 增加記憶體 |
| 儲存 | 使用率 > 75% | 80% | 增加儲存空間 |
| 網路 | 頻寬使用 > 80% | 85% | 升級網路頻寬 |
| 資料庫 | 連線數 > 100 | 120 | 增加讀取副本 |

#### 自動擴展設定
```yaml
# AWS Auto Scaling 設定範例
resource "aws_autoscaling_group" "gemin_platform" {
  min_size = 2
  max_size = 10
  desired_capacity = 4
  
  target_group_arns = [aws_lb_target_group.gemin.arn]
  
  scaling_policy {
    scaling_adjustment = 1
    adjustment_type = "ChangeInCapacity"
    cooldown = 300
  }
}
```

### 2. 性能基準測試

#### 定期壓力測試
```bash
# 使用 wrk 進行壓力測試
wrk -t12 -c400 -d30s https://api.gemin-platform.com/api/health

# 測試結果分析
# Requests/sec: 應 > 1000
# Latency (p95): 應 < 200ms
# Success rate: 應 > 99.9%
```

#### 資料庫性能測試
```sql
-- 查詢性能基準
EXPLAIN ANALYZE SELECT * FROM b2b_orders WHERE status = 'confirmed';

-- 索引效能測試
CREATE INDEX CONCURRENTLY test_idx ON b2b_orders(status);
EXPLAIN ANALYZE SELECT * FROM b2b_orders WHERE status = 'confirmed';
DROP INDEX test_idx;
```

## 📝 維護記錄

### 1. 維護日誌格式
```markdown
## 維護記錄 - 2026-02-20

### 維護類型
[ ] 例行維護 [x] 緊急修復 [ ] 安全更新 [ ] 性能優化

### 維護時間
開始: 2026-02-20 02:00 UTC
結束: 2026-02-20 03:30 UTC
停機時間: 1小時30分鐘

### 維護內容
1. 更新 PostgreSQL 安全修補程式
2. 更新 Nginx 配置增加緩衝區大小
3. 執行資料庫 vacuum 和 analyze

### 影響範圍
- API 服務暫時不可用
- 前端應用顯示維護頁面
- 已通知所有使用者

### 維護人員
- 張三 (技術負責人)
- 李四 (資料庫管理員)

### 驗證結果
- [x] 所有服務正常啟動
- [x] API 回應時間正常
- [x] 資料完整性驗證通過
- [x] 使用者回報無異常
```

### 2. 維護排程公告

#### 公告模板
```
【系統維護通知】

親愛的使用者：

為了提供更穩定的服務，我們將進行系統維護。

維護時間：YYYY-MM-DD HH:MM 至 YYYY-MM-DD HH:MM (UTC+8)
影響範圍：期間平台將暫時無法使用
維護內容：系統升級與性能優化

如有任何問題，請聯絡客服。

Gemin 平台團隊 敬上
```

#### 公告管道
- 應用程式內公告
- 官方網站公告
- 電子郵件通知
- 社群媒體公告

## 🆘 緊急應變程序

### 1. 服務中斷應變

#### 嚴重等級定義
- **P1 (緊急)**: 服務完全中斷，影響所有使用者
- **P2 (高)**: 核心功能異常，影響多數使用者
- **P3 (中)**: 非核心功能異常，影響部分使用者
- **P4 (低)**: 輕微問題，不影響主要功能

#### 應變流程
```
服務監測發現異常
    ↓
自動警報觸發
    ↓
技術團隊收到通知
    ↓
初步診斷與分類
    ↓
啟動應變程序
    ↓
故障排除與恢復
    ↓
事後分析與改進
```

### 2. 聯絡人清單

#### 緊急聯絡人 (24/7)
| 角色 | 姓名 | 電話 | 電子郵件 | 備註 |
|------|------|------|----------|------|
| 技術負責人 | 張三 | +886-912-345-678 | zhangsan@gemin-platform.com | P1/P2 |
| 系統管理員 | 李四 | +886-987-654-321 | lisi@gemin-platform.com | P1/P2/P3 |
| 資料庫管理員 | 王五 | +886-923-456-789 | wangwu@gemin-platform.com | 資料庫相關 |
| 客服主管 | 趙六 | +886-934-567-890 | zhaoliu@gemin-platform.com | 客戶溝通 |

#### 升級路徑
- **15分鐘無回應**: 通知上一級聯絡人
- **30分鐘未解決**: 通知技術總監
- **60分鐘未解決**: 通知執行長

---

**文件版本**: 1.0.0  
**最後更新**: 2026-02-20  
**維護團隊**: Gemin 平台技術團隊  
**緊急聯絡**: +886-2-1234-5678  
**文件狀態**: ✅ 生效中