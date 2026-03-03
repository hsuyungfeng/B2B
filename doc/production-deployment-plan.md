# B2BC 平台生產環境部署計劃

## 概述
本文件描述 B2BC 平台現代化專案的生產環境部署計劃，涵蓋基礎設施設定、安全配置、監控維運等關鍵項目。

## 部署架構

### 生產環境架構
```
┌─────────────────────────────────────────────────────────────────────┐
│                         生產環境架構                                   │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                   負載平衡器 (Load Balancer)                     │ │
│  │  • SSL/TLS 終止                                                │ │
│  │  • 健康檢查                                                    │ │
│  │  • 流量分配                                                    │ │
│  └────────────────────────────┬───────────────────────────────────┘ │
│                               ▼                                      │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                   應用伺服器叢集 (2+ 實例)                       │ │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐           │ │
│  │  │ API Server  │  │ API Server  │  │ API Server  │           │ │
│  │  │  (Node.js)  │  │  (Node.js)  │  │  (Node.js)  │           │ │
│  │  └─────────────┘  └─────────────┘  └─────────────┘           │ │
│  └────────────────────────────┬───────────────────────────────────┘ │
│                               ▼                                      │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                    資料庫叢集 (高可用性)                          │ │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐           │ │
│  │  │ PostgreSQL  │  │ PostgreSQL  │  │ PostgreSQL  │           │ │
│  │  │  (Primary)  │  │ (Replica 1) │  │ (Replica 2) │           │ │
│  │  └─────────────┘  └─────────────┘  └─────────────┘           │ │
│  └────────────────────────────┬───────────────────────────────────┘ │
│                               ▼                                      │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                    快取與訊息佇列                                 │ │
│  │  ┌─────────────┐  ┌─────────────┐                             │ │
│  │  │   Redis     │  │   Redis     │                             │ │
│  │  │ (主從複製)  │  │ (哨兵模式)  │                             │ │
│  │  └─────────────┘  └─────────────┘                             │ │
│  └────────────────────────────────────────────────────────────────┘ │
│                                                                     │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                    物件儲存 (S3 相容)                             │ │
│  │  • 使用者頭像                                                    │ │
│  │  • 商品圖片                                                      │ │
│  │  • 文件附件                                                      │ │
│  └────────────────────────────────────────────────────────────────┘ │
│                                                                     │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                    監控與日誌系統                                 │ │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐           │ │
│  │  │ Prometheus  │  │   Grafana   │  │    Loki     │           │ │
│  │  │  (指標收集) │  │ (視覺化)    │  │  (日誌)     │           │ │
│  │  └─────────────┘  └─────────────┘  └─────────────┘           │ │
│  └────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

## 部署步驟

### 階段 1: 基礎設施準備
1. **伺服器準備**
   - 申請/配置雲端伺服器 (建議: 4-8 CPU, 16-32GB RAM)
   - 設定網路與防火牆規則
   - 建立 VPC/子網隔離

2. **域名與 SSL**
   - 註冊/配置域名 (例如: b2bc-platform.com)
   - 申請 SSL 憑證 (Let's Encrypt 或商業憑證)
   - 設定 DNS 記錄

3. **儲存空間**
   - 設定物件儲存服務 (S3 相容)
   - 配置備份儲存空間

### 階段 2: 服務部署
1. **資料庫部署**
   ```bash
   # PostgreSQL 高可用性部署
   docker-compose -f docker-compose.prod.db.yml up -d
   
   # 初始化資料庫
   ./scripts/init-prod-db.sh
   ```

2. **應用伺服器部署**
   ```bash
   # 建置 Docker 映像
   docker build -t b2bc-api:prod -f api-server/Dockerfile.prod .
   docker build -t b2bc-admin:prod -f admin-web/Dockerfile.prod .
   
   # 部署應用
   docker-compose -f docker-compose.prod.app.yml up -d
   ```

3. **監控系統部署**
   ```bash
   # 部署監控堆疊
   docker-compose -f docker-compose.prod.monitoring.yml up -d
   ```

### 階段 3: 安全配置
1. **網路安全**
   - 設定防火牆規則 (只開放必要端口)
   - 啟用 DDoS 防護
   - 配置 WAF (Web Application Firewall)

2. **應用安全**
   - 設定環境變數 (不包含敏感資訊在程式碼中)
   - 啟用 API 速率限制
   - 配置 CORS 白名單

3. **資料安全**
   - 啟用資料庫加密
   - 設定定期備份
   - 配置存取控制

### 階段 4: 監控與告警
1. **效能監控**
   - API 回應時間
   - 資料庫查詢效能
   - 系統資源使用率

2. **業務監控**
   - 使用者註冊數
   - 訂單成交量
   - 交易金額統計

3. **告警設定**
   - 服務中斷告警
   - 效能異常告警
   - 安全事件告警

## 環境配置

### 生產環境變數
```env
# 資料庫
DB_HOST=postgres-primary.prod
DB_PORT=5432
DB_USERNAME=b2bc_prod_user
DB_PASSWORD=<secure_password>
DB_DATABASE=b2bc_prod

# Redis
REDIS_HOST=redis-primary.prod
REDIS_PORT=6379
REDIS_PASSWORD=<secure_password>

# JWT
JWT_SECRET=<secure_jwt_secret>
JWT_EXPIRES_IN=24h
JWT_REFRESH_SECRET=<secure_refresh_secret>
JWT_REFRESH_EXPIRES_IN=7d

# 物件儲存
S3_ENDPOINT=https://storage.b2bc-platform.com
S3_ACCESS_KEY=<access_key>
S3_SECRET_KEY=<secret_key>
S3_BUCKET=b2bc-prod

# 監控
PROMETHEUS_URL=http://prometheus.prod:9090
GRAFANA_URL=http://grafana.prod:3000

# 應用設定
NODE_ENV=production
LOG_LEVEL=info
API_RATE_LIMIT=100
CORS_ORIGINS=https://admin.b2bc-platform.com,https://app.b2bc-platform.com
```

### Docker Compose 配置 (生產版)
建立 `docker-compose.prod.yml`:
```yaml
version: '3.8'

services:
  # PostgreSQL 叢集
  postgres-primary:
    image: postgis/postgis:15-3.4-alpine
    container_name: b2bc-postgres-primary
    restart: always
    environment:
      POSTGRES_USER: ${DB_USERNAME}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: ${DB_DATABASE}
    volumes:
      - postgres-data:/var/lib/postgresql/data
      - ./backups:/backups
    networks:
      - b2bc-network
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${DB_USERNAME}"]
      interval: 30s
      timeout: 10s
      retries: 3

  # Redis 叢集
  redis-primary:
    image: redis:7-alpine
    container_name: b2bc-redis-primary
    restart: always
    command: redis-server --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis-data:/data
    networks:
      - b2bc-network
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 30s
      timeout: 10s
      retries: 3

  # API 伺服器
  api-server:
    image: b2bc-api:prod
    container_name: b2bc-api-prod
    restart: always
    depends_on:
      - postgres-primary
      - redis-primary
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgresql://${DB_USERNAME}:${DB_PASSWORD}@postgres-primary:5432/${DB_DATABASE}
      - REDIS_URL=redis://:${REDIS_PASSWORD}@redis-primary:6379
      - JWT_SECRET=${JWT_SECRET}
      - JWT_EXPIRES_IN=${JWT_EXPIRES_IN}
    ports:
      - "3000:3000"
    networks:
      - b2bc-network
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/api"]
      interval: 30s
      timeout: 10s
      retries: 3
    deploy:
      replicas: 3
      update_config:
        parallelism: 1
        delay: 10s

  # 管理後台
  admin-web:
    image: b2bc-admin:prod
    container_name: b2bc-admin-prod
    restart: always
    depends_on:
      - api-server
    environment:
      - VITE_API_URL=https://api.b2bc-platform.com
    ports:
      - "80:80"
    networks:
      - b2bc-network

  # 監控系統
  prometheus:
    image: prom/prometheus:latest
    container_name: b2bc-prometheus-prod
    restart: always
    volumes:
      - ./monitoring/prometheus/prometheus.yml:/etc/prometheus/prometheus.yml
      - prometheus-data:/prometheus
    ports:
      - "9090:9090"
    networks:
      - b2bc-network

  grafana:
    image: grafana/grafana:latest
    container_name: b2bc-grafana-prod
    restart: always
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=${GRAFANA_ADMIN_PASSWORD}
      - GF_USERS_ALLOW_SIGN_UP=false
    volumes:
      - grafana-data:/var/lib/grafana
      - ./monitoring/grafana/provisioning:/etc/grafana/provisioning
    ports:
      - "3000:3000"
    networks:
      - b2bc-network

networks:
  b2bc-network:
    driver: bridge

volumes:
  postgres-data:
  redis-data:
  prometheus-data:
  grafana-data:
```

## 備份與災難恢復

### 備份策略
1. **資料庫備份**
   ```bash
   # 每日完整備份
   0 2 * * * /usr/bin/docker exec b2bc-postgres-primary pg_dump -U b2bc_prod_user b2bc_prod > /backups/db-$(date +%Y%m%d).sql
   
   # 保留最近 30 天備份
   find /backups -name "db-*.sql" -mtime +30 -delete
   ```

2. **應用程式備份**
   - Docker 映像推送到私有 Registry
   - 設定檔版本控制
   - 環境變數加密儲存

### 恢復程序
1. **資料庫恢復**
   ```bash
   # 停止應用
   docker-compose -f docker-compose.prod.yml stop api-server admin-web
   
   # 恢復資料庫
   docker exec -i b2bc-postgres-primary psql -U b2bc_prod_user b2bc_prod < /backups/db-20250301.sql
   
   # 重啟應用
   docker-compose -f docker-compose.prod.yml start api-server admin-web
   ```

2. **應用恢復**
   ```bash
   # 從備份恢復
   docker-compose -f docker-compose.prod.yml up -d --force-recreate
   ```

## 效能調優

### 資料庫優化
```sql
-- 建立索引
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_b2b_orders_status ON b2b_orders(status);
CREATE INDEX idx_b2c_orders_status ON b2c_orders(status);

-- 查詢優化
ANALYZE users;
VACUUM ANALYZE;
```

### 應用優化
1. **快取策略**
   - Redis 快取熱門查詢結果
   - CDN 快取靜態資源
   - 瀏覽器快取設定

2. **連線池設定**
   ```javascript
   // TypeORM 連線池配置
   maxQueryExecutionTime: 10000, // 10秒超時
   poolSize: 20, // 連線池大小
   extra: {
     max: 30,
     connectionTimeoutMillis: 5000,
   }
   ```

## 監控告警規則

### Prometheus 告警規則
```yaml
groups:
  - name: b2bc_alerts
    rules:
      - alert: HighErrorRate
        expr: rate(http_requests_total{status=~"5.."}[5m]) / rate(http_requests_total[5m]) > 0.05
        for: 2m
        labels:
          severity: critical
        annotations:
          summary: "高錯誤率警報"
          description: "5分鐘內錯誤率超過 5%"
      
      - alert: HighResponseTime
        expr: histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])) > 2
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "高回應時間警報"
          description: "95% 請求回應時間超過 2 秒"
      
      - alert: ServiceDown
        expr: up == 0
        for: 1m
        labels:
          severity: critical
        annotations:
          summary: "服務離線警報"
          description: "{{ $labels.instance }} 服務離線"
```

### Grafana 儀表板
建立以下監控儀表板：
1. **系統健康儀表板**
   - CPU/Memory/Disk 使用率
   - 網路流量
   - 服務狀態

2. **業務指標儀表板**
   - 使用者註冊趨勢
   - 訂單成交量
   - 交易金額統計

3. **效能監控儀表板**
   - API 回應時間
   - 資料庫查詢效能
   - 快取命中率

## 上線檢查清單

### 技術檢查
- [ ] 所有服務正常運行
- [ ] 資料庫連線正常
- [ ] SSL 憑證有效
- [ ] 備份機制正常
- [ ] 監控系統正常

### 安全檢查
- [ ] 防火牆規則設定
- [ ] 敏感資訊加密
- [ ] 存取控制設定
- [ ] 安全掃描完成

### 業務檢查
- [ ] 主要功能測試通過
- [ ] 效能測試通過
- [ ] 使用者文件準備
- [ ] 支援團隊訓練

## 維護計畫

### 日常維護
1. **每日檢查**
   - 監控告警檢查
   - 備份狀態檢查
   - 系統日誌檢查

2. **每週維護**
   - 系統更新
   - 效能分析
   - 安全掃描

3. **每月維護**
   - 容量規劃
   - 備份恢復測試
   - 安全審計

### 緊急應變
1. **服務中斷**
   - 自動故障轉移
   - 手動恢復程序
   - 使用者通知

2. **資料遺失**
   - 備份恢復
   - 資料驗證
   - 根本原因分析

3. **安全事件**
   - 事件隔離
   - 影響評估
   - 修復與預防

## 文件與支援

### 營運文件
1. **系統架構文件**
2. **部署操作手冊**
3. **故障排除指南**
4. **API 文件**

### 支援管道
1. **技術支援**
   - 監控告警通知
   - 問題追蹤系統
   - 緊急聯絡管道

2. **使用者支援**
   - 使用者手冊
   - 常見問題
   - 聯絡客服

---

## 附錄

### A. 部署指令碼
建立 `deploy-prod.sh`:
```bash
#!/bin/bash

echo "開始部署 B2BC 生產環境..."

# 1. 停止現有服務
echo "停止現有服務..."
docker-compose -f docker-compose.prod.yml down

# 2. 更新程式碼
echo "更新程式碼..."
git pull origin main

# 3. 建置映像
echo "建置 Docker 映像..."
docker build -t b2bc-api:prod -f api-server/Dockerfile.prod .
docker build -t b2bc-admin:prod -f admin-web/Dockerfile.prod .

# 4. 啟動服務
echo "啟動服務..."
docker-compose -f docker-compose.prod.yml up -d

# 5. 健康檢查
echo "執行健康檢查..."
sleep 30
curl -f https://api.b2bc-platform.com/health || echo "健康檢查失敗"

echo "部署完成！"
```

### B. 監控設定檔
建立 `monitoring/prometheus/prometheus.yml`:
```yaml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

alerting:
  alertmanagers:
    - static_configs:
        - targets:
          - alertmanager:9093

rule_files:
  - "alerts.yml"

scrape_configs:
  - job_name: 'b2bc-api'
    static_configs:
      - targets: ['api-server:3000']
    metrics_path: '/metrics'
    
  - job_name: 'postgres'
    static_configs:
      - targets: ['postgres-exporter:9187']
      
  - job_name: 'redis'
    static_configs:
      - targets: ['redis-exporter:9121']
```

### C. 環境檢查指令碼
建立 `check-prod-env.sh`:
```bash
#!/bin/bash

echo "=== 生產環境檢查 ==="

# 檢查服務狀態
echo "1. 檢查 Docker 服務..."
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

# 檢查資料庫連線
echo "2. 檢查資料庫連線..."
docker exec b2bc-postgres-primary pg_isready -U b2bc_prod_user

# 檢查 API 健康
echo "3. 檢查 API 健康..."
curl -s https://api.b2bc-platform.com/health | jq .

# 檢查監控系統
echo "4. 檢查監控系統..."
curl -s http://localhost:9090/api/v1/query?query=up | jq .

echo "檢查完成！"
```

---

**文件版本**: v1.0  
**建立日期**: 2026-03-01  
**更新日期**: 2026-03-01  
**負責人**: OpenCode AI Assistant