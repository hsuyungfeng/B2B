# B2BC 平台部署指南

## 目錄
1. [系統需求](#系統需求)
2. [快速開始](#快速開始)
3. [環境設定](#環境設定)
4. [Docker 部署](#docker-部署)
5. [手動部署](#手動部署)
6. [監控設定](#監控設定)
7. [備份與恢復](#備份與恢復)
8. [故障排除](#故障排除)

## 系統需求

### 最低需求
- **CPU**: 2 核心
- **記憶體**: 4 GB RAM
- **儲存空間**: 20 GB
- **作業系統**: Ubuntu 20.04+ / CentOS 8+ / macOS 12+

### 軟體需求
- **Docker**: 20.10+
- **Docker Compose**: 2.0+
- **Node.js**: 18+ (僅手動部署需要)
- **PostgreSQL**: 15+
- **Redis**: 7+

## 快速開始

### 使用 Docker Compose (推薦)

1. 複製專案
```bash
git clone <repository-url>
cd B2BC
```

2. 設定環境變數
```bash
cp .env.example .env
# 編輯 .env 檔案，設定必要的環境變數
```

3. 啟動服務
```bash
docker-compose up -d
```

4. 驗證部署
```bash
# 檢查服務狀態
docker-compose ps

# 查看日誌
docker-compose logs -f api-server

# 測試 API
curl http://localhost:3000/
```

## 環境設定

### 必要環境變數

建立 `.env` 檔案並設定以下變數：

```env
# 資料庫設定
DATABASE_URL=postgresql://postgres:password@postgres:5432/b2bc

# Redis 設定
REDIS_URL=redis://redis:6379

# JWT 設定
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# API 設定
API_PORT=3000
API_HOST=0.0.0.0
NODE_ENV=production

# 前端設定
VITE_API_URL=http://localhost:3000

# 郵件設定 (可選)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=noreply@b2bc.com
```

### 安全建議
1. 使用強密碼生成器產生 `JWT_SECRET`
2. 定期輪換密鑰
3. 使用 HTTPS 生產環境
4. 設定防火牆規則

## Docker 部署

### 生產環境部署

1. 建立生產環境配置
```bash
cp docker-compose.yml docker-compose.prod.yml
```

2. 修改生產配置
```yaml
# 在 docker-compose.prod.yml 中增加：
services:
  api-server:
    deploy:
      resources:
        limits:
          cpus: '1'
          memory: 1G
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

3. 啟動生產環境
```bash
docker-compose -f docker-compose.prod.yml up -d
```

### 擴展部署

1. 增加 API 伺服器實例
```bash
docker-compose up -d --scale api-server=3
```

2. 使用 Nginx 負載均衡
```bash
# 建立 nginx 配置
mkdir -p nginx
cat > nginx/nginx.conf << EOF
upstream api_servers {
    server api-server:3000;
}

server {
    listen 80;
    
    location / {
        proxy_pass http://api_servers;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
EOF
```

## 手動部署

### 後端 API 部署

1. 安裝依賴
```bash
cd api-server
npm ci --only=production
```

2. 建置應用程式
```bash
npm run build
```

3. 設定系統服務
```bash
sudo nano /etc/systemd/system/b2bc-api.service
```

```ini
[Unit]
Description=B2BC API Server
After=network.target postgresql.service redis.service

[Service]
Type=simple
User=nodejs
WorkingDirectory=/opt/b2bc/api-server
ExecStart=/usr/bin/node dist/main.js
Environment=NODE_ENV=production
Environment=DATABASE_URL=postgresql://postgres:password@localhost:5432/b2bc
Restart=always

[Install]
WantedBy=multi-user.target
```

4. 啟動服務
```bash
sudo systemctl daemon-reload
sudo systemctl enable b2bc-api
sudo systemctl start b2bc-api
```

### 前端後台部署

1. 建置前端
```bash
cd admin-web
npm ci
npm run build
```

2. 部署到 Nginx
```bash
sudo cp -r dist/* /var/www/html/b2bc-admin/
```

3. Nginx 配置
```nginx
server {
    listen 80;
    server_name admin.b2bc.com;
    
    root /var/www/html/b2bc-admin;
    index index.html;
    
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    location /api/ {
        proxy_pass http://localhost:3000/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## 監控設定

### 啟動監控服務
```bash
docker-compose -f docker-compose.monitoring.yml up -d
```

### 存取監控面板
- **Grafana**: http://localhost:3000 (admin/admin)
- **Prometheus**: http://localhost:9090
- **cAdvisor**: http://localhost:8080

### 預設儀表板
1. 系統資源監控
2. API 效能監控
3. 資料庫監控
4. 應用程式日誌

## 備份與恢復

### 資料庫備份
```bash
# 每日備份腳本
#!/bin/bash
BACKUP_DIR="/backup/postgres"
DATE=$(date +%Y%m%d_%H%M%S)

docker exec b2bc-postgres pg_dump -U postgres b2bc > $BACKUP_DIR/b2bc_$DATE.sql
gzip $BACKUP_DIR/b2bc_$DATE.sql

# 保留最近 7 天備份
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete
```

### 資料恢復
```bash
gunzip -c backup_file.sql.gz | docker exec -i b2bc-postgres psql -U postgres b2bc
```

### 完整系統備份
```bash
# 備份所有資料
docker-compose exec postgres pg_dumpall -U postgres > full_backup.sql
tar -czf b2bc_backup_$(date +%Y%m%d).tar.gz \
    full_backup.sql \
    uploads/ \
    .env
```

## 故障排除

### 常見問題

1. **API 伺服器無法啟動**
```bash
# 檢查日誌
docker-compose logs api-server

# 檢查資料庫連接
docker-compose exec postgres psql -U postgres -c "\l"

# 重啟服務
docker-compose restart api-server
```

2. **資料庫連接問題**
```bash
# 檢查資料庫狀態
docker-compose exec postgres pg_isready

# 檢查連接數
docker-compose exec postgres psql -U postgres -c "SELECT count(*) FROM pg_stat_activity;"
```

3. **記憶體不足**
```bash
# 查看記憶體使用
docker stats

# 限制容器記憶體
# 在 docker-compose.yml 中增加：
services:
  api-server:
    deploy:
      resources:
        limits:
          memory: 1G
```

4. **日誌檔案過大**
```bash
# 設定日誌輪轉
docker-compose logs --tail=100 api-server
docker-compose exec api-server sh -c 'echo "" > /var/log/api-server.log'
```

### 效能優化

1. **資料庫索引優化**
```sql
-- 常用查詢索引
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_products_supplier_id ON products(supplier_id);
```

2. **Redis 快取設定**
```yaml
# 在 docker-compose.yml 中
services:
  redis:
    command: redis-server --maxmemory 256mb --maxmemory-policy allkeys-lru
```

3. **API 回應快取**
```javascript
// 在 NestJS 中啟用快取
@CacheKey('products')
@CacheTTL(60) // 60 秒
@Get('products')
async getProducts() {
  return this.productsService.findAll();
}
```

### 安全檢查清單

- [ ] 使用 HTTPS
- [ ] 設定防火牆
- [ ] 定期更新密碼
- [ ] 啟用日誌審計
- [ ] 設定備份策略
- [ ] 監控異常登入
- [ ] 定期安全掃描

## 支援與聯絡

### 文件資源
- [API 文件](http://localhost:3000/api)
- [管理後台](http://localhost:3001)
- [監控面板](http://localhost:3000)

### 問題回報
1. 檢查現有問題
2. 提供詳細錯誤訊息
3. 包含環境資訊
4. 提供重現步驟

### 緊急聯絡
- **系統管理員**: admin@b2bc.com
- **技術支援**: support@b2bc.com
- **安全問題**: security@b2bc.com

---

**最後更新**: 2026-03-01  
**版本**: 2.0.0  
**狀態**: 生產就緒