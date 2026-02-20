# Phase 9: 備份與災難恢復策略

## 執行日期
2026-02-19

## 策略目標
確保 Gemin 統一團購生態系統的資料安全性與業務持續性，實現 RPO（恢復點目標）< 15 分鐘，RTO（恢復時間目標）< 4 小時。

## 1. 備份策略

### 1.1 備份類型與頻率
| 備份類型 | 備份頻率 | 保留時間 | 儲存位置 | 加密 |
|----------|----------|----------|----------|------|
| **完整資料庫備份** | 每日 02:00 | 30 天 | 主要: 雲端物件儲存 (S3) | AES-256 |
| **增量資料庫備份** | 每 4 小時 | 7 天 | 主要: 雲端物件儲存 (S3) | AES-256 |
| **交易日誌備份** | 每 15 分鐘 | 24 小時 | 主要: 本地 SSD | AES-256 |
| **應用程式配置備份** | 每次變更 | 90 天 | Git 版本控制 | - |
| **使用者上傳檔案** | 即時同步 | 永久 | 雲端物件儲存 + CDN | AES-256 |

### 1.2 備份排程
```bash
# 每日完整備份排程 (cron)
0 2 * * * /opt/backup/scripts/full-backup.sh

# 每 4 小時增量備份
0 */4 * * * /opt/backup/scripts/incremental-backup.sh

# 每 15 分鐘 WAL 備份
*/15 * * * * /opt/backup/scripts/wal-backup.sh
```

### 1.3 備份驗證
| 驗證項目 | 驗證頻率 | 驗證方法 | 成功標準 |
|----------|----------|----------|----------|
| 備份完整性 | 每日 | 校驗和檢查 + 部分恢復測試 | 校驗和匹配，恢復測試成功 |
| 備份可用性 | 每週 | 隨機選擇備份進行完整恢復 | 完整恢復成功，資料一致性 |
| 備份加密 | 每月 | 金鑰輪換與解密測試 | 所有備份可解密 |
| 備份性能 | 每季 | 備份與恢復時間測量 | 符合 RPO/RTO 要求 |

## 2. PostgreSQL 備份實施

### 2.1 基礎備份配置
```bash
#!/bin/bash
# /opt/backup/scripts/full-backup.sh

#!/bin/bash
set -e

# 環境變數
BACKUP_DIR="/var/backups/postgresql"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/full_$DATE.sql.gz"
ENCRYPTION_KEY=$(cat /etc/backup/encryption.key)

# 建立備份目錄
mkdir -p $BACKUP_DIR

# 執行完整備份
echo "[$(date)] Starting full PostgreSQL backup..."
pg_dumpall -h localhost -U postgres | \
  gzip | \
  openssl enc -aes-256-cbc -salt -pass pass:$ENCRYPTION_KEY -out $BACKUP_FILE

# 上傳到雲端儲存
echo "[$(date)] Uploading backup to cloud storage..."
aws s3 cp $BACKUP_FILE s3://gemin-backups/postgresql/full/$DATE.sql.gz.enc \
  --storage-class STANDARD_IA

# 保留本地備份 7 天
find $BACKUP_DIR -name "full_*.sql.gz" -mtime +7 -delete

echo "[$(date)] Full backup completed: $BACKUP_FILE"
```

### 2.2 WAL 歸檔備份
```bash
# postgresql.conf
wal_level = replica
archive_mode = on
archive_command = 'test ! -f /var/lib/postgresql/wal_archive/%f && cp %p /var/lib/postgresql/wal_archive/%f'
archive_timeout = 900  # 15 分鐘
```

### 2.3 時間點恢復 (PITR) 配置
```bash
#!/bin/bash
# /opt/backup/scripts/restore-pitr.sh

#!/bin/bash
set -e

# 參數
BACKUP_DATE=$1  # YYYYMMDD_HHMMSS
RECOVERY_TARGET=$2  # '2026-02-19 14:30:00'
RESTORE_DIR="/var/lib/postgresql/restore_$(date +%s)"

echo "[$(date)] Starting PITR restore to $RECOVERY_TARGET..."

# 下載完整備份
aws s3 cp s3://gemin-backups/postgresql/full/$BACKUP_DATE.sql.gz.enc $RESTORE_DIR/

# 解密備份
openssl enc -aes-256-cbc -d -pass pass:$ENCRYPTION_KEY \
  -in $RESTORE_DIR/$BACKUP_DATE.sql.gz.enc \
  -out $RESTORE_DIR/full_backup.sql.gz

# 解壓縮
gunzip $RESTORE_DIR/full_backup.sql.gz

# 停止 PostgreSQL
systemctl stop postgresql

# 清理資料目錄
rm -rf /var/lib/postgresql/data/*
pg_basebackup -D /var/lib/postgresql/data -X stream -P -U replicator

# 配置恢復
cat > /var/lib/postgresql/data/recovery.conf << EOF
restore_command = 'cp /var/lib/postgresql/wal_archive/%f %p'
recovery_target_time = '$RECOVERY_TARGET'
recovery_target_inclusive = false
EOF

# 啟動 PostgreSQL
systemctl start postgresql

echo "[$(date)] PITR restore completed. Database recovered to $RECOVERY_TARGET"
```

## 3. 災難恢復計畫

### 3.1 災難等級定義
| 等級 | 描述 | RTO | RPO | 恢復程序 |
|------|------|-----|-----|----------|
| **等級 1** | 單一伺服器故障 | 2 小時 | 15 分鐘 | 自動故障轉移 |
| **等級 2** | 資料中心中斷 | 4 小時 | 1 小時 | 異地備援啟動 |
| **等級 3** | 區域性災難 | 8 小時 | 4 小時 | 跨區域恢復 |
| **等級 4** | 重大資料損毀 | 24 小時 | 24 小時 | 從備份完全重建 |

### 3.2 恢復程序流程圖
```
事件偵測 → 災難等級判定 → 啟動應變小組 → 執行恢復程序
    ↓           ↓               ↓              ↓
監控警報      等級 1-4       通知相關人員   根據等級執行對應恢復
    ↓           ↓               ↓              ↓
記錄事件      決定 RTO/RPO    分配任務       驗證恢復結果
```

### 3.3 等級 1 恢復程序（單一伺服器故障）
```bash
#!/bin/bash
# disaster-recovery-level1.sh

# 1. 偵測故障
if ! curl -f http://primary-server:8090/health; then
    echo "[$(date)] Primary server detected as down"
    
    # 2. 自動故障轉移
    echo "[$(date)] Promoting standby server..."
    ssh standby-server "sudo pg_ctl promote -D /var/lib/postgresql/data"
    
    # 3. 更新 DNS/負載平衡器
    echo "[$(date)] Updating load balancer..."
    aws route53 change-resource-record-sets \
        --hosted-zone-id ZONE_ID \
        --change-batch '{"Changes":[{"Action":"UPSERT","ResourceRecordSet":{"Name":"api.gemin.com","Type":"A","TTL":300,"ResourceRecords":[{"Value":"STANDBY_IP"}]}}]}'
    
    # 4. 通知團隊
    echo "[$(date)] Sending notifications..."
    curl -X POST -H 'Content-type: application/json' \
        --data '{"text":"🚨 Level 1 Disaster: Primary server failed. Standby promoted."}' \
        $SLACK_WEBHOOK
    
    # 5. 開始修復主要伺服器
    echo "[$(date)] Starting primary server repair..."
    # ... 修復程序
fi
```

### 3.4 等級 2 恢復程序（資料中心中斷）
```bash
#!/bin/bash
# disaster-recovery-level2.sh

# 1. 啟動異地備援
echo "[$(date)] Activating DR site..."

# 2. 從最近備份恢復資料庫
RECENT_BACKUP=$(aws s3 ls s3://gemin-backups/postgresql/full/ | sort | tail -1 | awk '{print $4}')
aws s3 cp s3://gemin-backups/postgresql/full/$RECENT_BACKUP /dr-site/

# 3. 啟動 DR 環境
cd /dr-site
docker-compose up -d

# 4. 切換流量
echo "[$(date)] Switching traffic to DR site..."
# ... 更新全域負載平衡器配置

# 5. 通知與協調
echo "[$(date)] Notifying stakeholders..."
# ... 傳送通知給所有相關團隊
```

## 4. 高可用性架構

### 4.1 PostgreSQL 高可用配置
```
主資料庫 (台北) ──同步複製──> 備用資料庫 (台北)
       │                            │
       ├──非同步複製──> 異地備援 (東京)
       │
       └──WAL 歸檔──> 雲端物件儲存
```

### 4.2 應用伺服器高可用
```yaml
# docker-compose-ha.yml
version: '3.8'
services:
  pocketbase-primary:
    image: pocketbase/pocketbase:latest
    ports:
      - "8090:8090"
    environment:
      - PB_DATABASE_URL=postgres://replicator:password@postgres-primary:5432/gemin
    deploy:
      replicas: 2
      restart_policy:
        condition: on-failure

  pocketbase-standby:
    image: pocketbase/pocketbase:latest
    ports:
      - "8091:8090"
    environment:
      - PB_DATABASE_URL=postgres://replicator:password@postgres-standby:5432/gemin
    command: ["serve", "--http=0.0.0.0:8090"]
    deploy:
      replicas: 2
      restart_policy:
        condition: on-failure

  haproxy:
    image: haproxy:latest
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./haproxy.cfg:/usr/local/etc/haproxy/haproxy.cfg
```

### 4.3 負載平衡器健康檢查配置
```haproxy
# haproxy.cfg
frontend http_front
    bind *:80
    bind *:443 ssl crt /etc/ssl/certs/gemin.pem
    option forwardfor
    default_backend http_back

backend http_back
    balance roundrobin
    option httpchk GET /api/health
    server primary1 primary1:8090 check fall 3 rise 2
    server primary2 primary2:8090 check fall 3 rise 2
    server standby1 standby1:8090 check backup fall 3 rise 2
    server standby2 standby2:8090 check backup fall 3 rise 2
```

## 5. 備份監控與警報

### 5.1 監控指標
| 指標 | 警報條件 | 警報級別 | 回應時間 |
|------|----------|----------|----------|
| 備份成功率 | < 95% (24h 滾動) | 嚴重 | 1 小時 |
| 備份延遲 | > 30 分鐘 | 警告 | 2 小時 |
| 備份大小異常 | ±50% 日波動 | 警告 | 4 小時 |
| 恢復測試失敗 | 任何失敗 | 嚴重 | 立即 |
| 儲存空間不足 | < 20% 可用 | 警告 | 8 小時 |

### 5.2 Prometheus 警報規則
```yaml
- alert: BackupFailed
  expr: increase(backup_failed_total[24h]) > 0
  for: 1h
  labels:
    severity: critical
  annotations:
    summary: "備份失敗"
    description: "過去 24 小時有 {{ $value }} 次備份失敗"

- alert: BackupLatencyHigh
  expr: backup_duration_seconds > 1800
  for: 30m
  labels:
    severity: warning
  annotations:
    summary: "備份延遲過高"
    description: "備份耗時超過 30 分鐘"
```

## 6. 定期恢復演練

### 6.1 演練排程
| 演練類型 | 頻率 | 參與團隊 | 演練目標 |
|----------|------|----------|----------|
| 檔案級恢復 | 每月 | DevOps | 驗證單一檔案恢復能力 |
| 資料庫恢復 | 每季 | DevOps + DBA | 驗證 PITR 恢復能力 |
| 完整災難恢復 | 每半年 | 全技術團隊 | 驗證端到端恢復流程 |
| 無預警演練 | 每年 | 全公司 | 測試應變能力 |

### 6.2 演練檢查清單
```markdown
## 恢復演練檢查清單

### 事前準備
- [ ] 通知所有相關團隊演練時間
- [ ] 準備演練環境（隔離的測試環境）
- [ ] 備份當前生產狀態（以防需要回滾）
- [ ] 分配演練角色與職責

### 演練執行
- [ ] 模擬災難事件（停止主要伺服器）
- [ ] 啟動應變程序
- [ ] 執行備份恢復
- [ ] 驗證資料完整性
- [ ] 驗證應用程式功能
- [ ] 測量 RTO/RPO 達成情況

### 事後檢討
- [ ] 記錄所有問題與改進點
- [ ] 更新災難恢復文件
- [ ] 更新自動化腳本
- [ ] 安排後續改進項目
```

## 7. 成本與儲存規劃

### 7.1 儲存成本估算
| 儲存類型 | 容量需求 | 每月成本 | 供應商 |
|----------|----------|----------|--------|
| 本地備份 (SSD) | 500 GB | $50 | 本地儲存陣列 |
| 雲端物件儲存 (熱) | 1 TB | $23 | AWS S3 Standard |
| 雲端物件儲存 (冷) | 10 TB | $20 | AWS S3 Glacier |
| 異地備援伺服器 | 2 vCPU, 8GB RAM | $80 | AWS EC2 |
| **月總成本** | - | **$173** | - |

### 7.2 成本優化策略
1. **分層儲存**：根據存取頻率使用不同儲存層級
2. **壓縮與去重**：啟用備份壓縮，預期壓縮率 70%
3. **生命週期策略**：自動將舊備份移至低成本儲存
4. **本地快取**：頻繁存取資料保留在本地快取

## 8. 合規與審計

### 8.1 合規要求
| 合規標準 | 備份要求 | 實施方法 |
|----------|----------|----------|
| **GDPR** | 個人資料保護、刪除權 | 加密備份、可刪除性 |
| **PCI DSS** | 支付資料保護 | 嚴格存取控制、加密 |
| **SOC 2** | 可用性、安全性、機密性 | 定期審計、存取日誌 |
| **本地法規** | 資料本地化要求 | 本地備份儲存 |

### 8.2 審計記錄
```bash
# 備份審計日誌格式
{
  "timestamp": "2026-02-19T02:00:00Z",
  "backup_type": "full",
  "database": "gemin",
  "size_bytes": 1572864000,
  "duration_seconds": 1250,
  "checksum": "sha256:abc123...",
  "encryption": "AES-256-CBC",
  "storage_location": "s3://gemin-backups/postgresql/full/20260219_020000.sql.gz.enc",
  "status": "success",
  "initiated_by": "automated"
}
```

## 9. 實施時間表

### 9.1 Phase 1：基礎備份 (第 1-2 週)
- [ ] 設定 PostgreSQL 基礎備份
- [ ] 配置雲端儲存連線
- [ ] 建立自動化備份腳本
- [ ] 設定基礎監控

### 9.2 Phase 2：高可用性 (第 3-4 週)
- [ ] 設定 PostgreSQL 複製
- [ ] 部署負載平衡器
- [ ] 配置自動故障轉移
- [ ] 進行第一次災難恢復演練

### 9.3 Phase 3：優化與合規 (第 5-6 週)
- [ ] 實施分層儲存策略
- [ ] 設定合規審計
- [ ] 優化備份效能
- [ ] 建立完整文件

## 10. 維護與改進

### 10.1 定期審查
- **每月**：檢查備份成功率、儲存使用率
- **每季**：執行恢復演練、更新恢復程序
- **每年**：全面審查災難恢復計畫、評估新技術

### 10.2 持續改進
1. **自動化程度**：持續增加自動化，減少人工介入
2. **恢復時間**：持續優化以縮短 RTO
3. **成本效率**：定期審查成本，尋找優化機會
4. **技術更新**：評估新備份與恢復技術

---

**文件版本**: 1.0  
**創建日期**: 2026-02-19  
**下次審查**: 2026-03-19  
**負責人**: DevOps 團隊主管  
**核准人**: CTO