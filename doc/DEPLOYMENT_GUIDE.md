# B2BC 平台 - 詳細部署指南

> **專案代號**: B2BC  
> **版本**: 2.1.0  
> **更新日期**: 2026-03-03  
> **狀態**: 生產就緒

---

## 目錄

1. [系統概述](#1-系統概述)
2. [技術架構](#2-技術架構)
3. [環境需求](#3-環境需求)
4. [快速開始](#4-快速開始)
5. [開發環境部署](#5-開發環境部署)
6. [生產環境部署](#6-生產環境部署)
7. [服務配置](#7-服務配置)
8. [API 文件](#8-api-文件)
9. [監控系統](#9-監控系統)
10. [備份與恢復](#10-備份與恢復)
11. [故障排除](#11-故障排除)
12. [維護指南](#12-維護指南)

---

## 1. 系統概述

B2BC 平台是一個現代化的 B2B2C 團購電子商務平台，支援：

| 功能 | 說明 |
|------|------|
| **B2B 採購** | 供應商向團購主批發商品 |
| **B2C 銷售** | 團購主向消費者零售商品 |
| **5公里搜尋** | 消費者可搜尋附近5公里內的團購主 |
| **邀請系統** | 消費者可邀請團購主成為自己的團購主 |
| **財務系統** | 自動扣費、月結算、購物金 |
| **驗證系統** | 用戶分級驗證（LEVEL_0 到 LEVEL_3） |

### 角色權限

| 角色 | 權限 |
|------|------|
| **super_admin** | 總管理員，可管理所有功能 |
| **supplier** | 供應商，可發布B2B商品、管理訂單 |
| **leader** | 團購主，可採購B2B商品、發布B2C商品、管理取貨點 |
| **consumer** | 消費者，可瀏覽商品、下單購買 |

---

## 2. 技術架構

```
┌─────────────────────────────────────────────────────────────────┐
│                         系統架構                                  │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────────────┐    ┌──────────────────────┐         │
│  │   React Admin Web    │    │   Flutter Mobile     │         │
│  │   (Port 5173)       │    │   App                │         │
│  └──────────┬───────────┘    └──────────┬───────────┘         │
│             │                            │                      │
│             └────────────┬───────────────┘                      │
│                          ▼                                       │
│             ┌──────────────────────┐                            │
│             │   NestJS API Server  │                            │
│             │   (Port 3000)        │                            │
│             └──────────┬───────────┘                            │
│                        │                                         │
│      ┌─────────────────┼─────────────────┐                      │
│      ▼                 ▼                 ▼                      │
│  ┌────────┐      ┌────────┐      ┌────────┐                 │
│  │PostgreSQL│      │  Redis │      │ 監控系統 │                 │
│  │ +PostGIS │      │        │      │Prometheus│                 │
│  └────────┘      └────────┘      │Grafana  │                 │
│                                   └─────────┘                  │
└─────────────────────────────────────────────────────────────────┘
```

### 技術棧

| 層級 | 技術 | 版本 |
|------|------|------|
| **前端網頁** | React + Vite + Ant Design | React 18+ |
| **行動應用** | Flutter | 3.x |
| **後端框架** | NestJS | v10+ |
| **ORM** | TypeORM | 最新穩定版 |
| **資料庫** | PostgreSQL + PostGIS | 15 / 3.4 |
| **快取** | Redis | 7.x |
| **認證** | JWT + Passport | - |
| **監控** | Prometheus + Grafana | - |
| **部署** | Docker + Docker Compose | - |

---

## 3. 環境需求

### 開發環境

| 項目 | 需求 |
|------|------|
| Node.js | v18+ |
| npm | v9+ |
| PostgreSQL | v15+ |
| Redis | v7+ |
| Docker | v24+ |
| Flutter SDK | v3.x |

### 生產環境

| 項目 | 最低需求 | 建議規格 |
|------|----------|----------|
| CPU | 2 cores | 4+ cores |
| RAM | 4 GB | 8+ GB |
| 磁碟 | 50 GB | 100+ GB SSD |
| 作業系統 | Ubuntu 20.04+ | Ubuntu 22.04 LTS |

---

## 4. 快速開始

### 4.1 克隆專案

```bash
git clone https://github.com/your-repo/B2BC.git
cd B2BC
```

### 4.2 啟動開發環境

```bash
# 啟動資料庫和 Redis
docker-compose up -d postgres redis

# 啟動後端
cd api-server
npm install
npm run start:dev

# 啟動前端（新終端）
cd admin-web
npm install
npm run dev
```

### 4.3 訪問服務

| 服務 | URL |
|------|-----|
| 前端網頁 | http://localhost:5173 |
| 後端 API | http://localhost:3000 |
| API 文件 | http://localhost:3000/api/docs |

---

## 5. 開發環境部署

### 5.1 後端部署

```bash
# 進入後端目錄
cd api-server

# 安裝依賴
npm install

# 複製環境變數範本
cp .env.example .env

# 編輯環境變數
# 請確保以下變數已設定：
# - DB_HOST=localhost
# - DB_PORT=5432
# - DB_USERNAME=postgres
# - DB_PASSWORD=your_password
# - DB_DATABASE=b2bc
# - JWT_SECRET=your_jwt_secret

# 啟動開發服務
npm run start:dev
```

### 5.2 前端部署

```bash
# 進入前端目錄
cd admin-web

# 安裝依賴
npm install

# 啟動開發服務
npm run dev
```

### 5.3 資料庫初始化

```bash
# 連線到 PostgreSQL
psql -h localhost -U postgres -d b2bc

# 執行初始化腳本（可選）
# 參考 doc/ 目录下的数据库脚本
```

---

## 6. 生產環境部署

### 6.1 Docker Compose 部署

```bash
# 複製生產環境配置
cp docker-compose.production.yml docker-compose.yml

# 編輯環境變數
cp .env.production.template .env.production
# 編輯 .env.production 中的所有變數

# 啟動所有服務
docker-compose up -d

# 檢查服務狀態
docker-compose ps
```

### 6.2 手動部署

```bash
# 1. 構建後端
cd api-server
npm run build

# 2. 構建前端
cd ../admin-web
npm run build

# 3. 配置 Nginx
# 參考 doc/deployment/nginx.conf

# 4. 啟動服務
# 使用 PM2 或 systemd 管理 Node.js 進程
```

### 6.3 生產環境變數

```bash
# 後端環境變數 (.env)
NODE_ENV=production
PORT=3000
DB_HOST=postgres
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_secure_password
DB_DATABASE=b2bc
JWT_SECRET=your_very_long_secure_jwt_secret
JWT_EXPIRES_IN=1d
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password
CORS_ORIGIN=https://your-domain.com
```

---

## 7. 服務配置

### 7.1 PostgreSQL 配置

```sql
-- 啟用 PostGIS
CREATE EXTENSION IF NOT EXISTS postgis;

-- 創建資料庫
CREATE DATABASE b2bc;
```

### 7.2 Redis 配置

```bash
# Redis 生產配置建議
maxmemory 256mb
maxmemory-policy allkeys-lru
appendonly yes
```

### 7.3 Nginx 配置

```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/ssl/certs/your-cert.crt;
    ssl_certificate_key /etc/ssl/private/your-key.key;

    # 前端靜態文件
    location / {
        root /var/www/b2bc-admin-web/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # API 代理
    location /api/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## 8. API 文件

### 8.1 Swagger UI

部署完成後，可通過以下地址訪問 API 文件：

```
http://localhost:3000/api/docs
```

### 8.2 主要 API 端點

| 模組 | 端點 | 說明 |
|------|------|------|
| **Auth** | POST /auth/login | 用戶登入 |
| | POST /auth/register | 用戶註冊 |
| | POST /auth/refresh | 刷新 Token |
| **Users** | GET /users | 用戶列表 |
| | POST /users | 創建用戶 |
| **B2B** | GET /b2b/products | B2B 商品列表 |
| | POST /b2b/orders | 創建 B2B 訂單 |
| **B2C** | GET /b2c/products | B2C 商品列表 |
| | GET /b2c/products/nearby | 附近商品 |
| **Cart** | GET /cart | 購物車 |
| | POST /cart/items | 加入購物車 |
| **Bonus** | GET /bonus | 購物金記錄 |
| **Fees** | GET /fees | 平台費用 |

### 8.3 測試帳號

| 角色 | 帳號 | 密碼 |
|------|------|------|
| 總管理員 | admin@b2bc.com | newpass123 |
| 供應商 | supplier@b2bc.com | newpass123 |
| 團購主 | test@example.com | newpass123 |
| 消費者 | consumer@test.com | newpass123 |

---

## 9. 監控系統

### 9.1 Prometheus

```bash
# 訪問 Prometheus
http://localhost:9090
```

### 9.2 Grafana

```bash
# 訪問 Grafana
http://localhost:3001
# 預設帳號: admin
# 預設密碼: admin (首次登入需更改)
```

### 9.3 告警規則

監控系統包含以下告警規則：

- API 錯誤率過高
- 響應時間過長
- 資料庫連接數過多
- 磁碟空間不足
- 記憶體使用率過高

---

## 10. 備份與恢復

### 10.1 資料庫備份

```bash
# 自動備份腳本
./scripts/backup-db.sh

# 手動備份
pg_dump -h localhost -U postgres b2bc > backup_$(date +%Y%m%d).sql
```

### 10.2 資料庫恢復

```bash
# 恢復資料庫
psql -h localhost -U postgres b2bc < backup_20260303.sql
```

### 10.3 自動化備份

```bash
# 添加 crontab 任務
crontab -e

# 每天凌晨 3 點執行備份
0 3 * * * /home/amd/DevSoft/B2BC/scripts/backup-db.sh
```

---

## 11. 故障排除

### 11.1 常見問題

#### 資料庫連接失敗

```bash
# 檢查 PostgreSQL 狀態
docker-compose ps postgres

# 檢查日誌
docker-compose logs postgres

# 重新啟動
docker-compose restart postgres
```

#### API 響應緩慢

```bash
# 檢查 API 日誌
docker-compose logs api-server

# 檢查資源使用
docker stats
```

#### 前端頁面空白

```bash
# 檢查瀏覽器控制台錯誤
# 常見問題：CORS 配置錯誤

# 檢查後端 CORS 配置
cat api-server/.env | grep CORS
```

### 11.2 服務健康檢查

```bash
# 後端健康檢查
curl http://localhost:3000/api

# 資料庫連接
docker exec -it b2bc-postgres psql -U postgres -d b2bc -c "SELECT 1"

# Redis 連接
docker exec -it b2bc-redis redis-cli ping
```

---

## 12. 維護指南

### 12.1 日誌管理

```bash
# 查看 API 日誌
docker-compose logs -f api-server

# 日誌輪轉
# Docker Compose 預設使用 json-file 日誌驅動
# 可在 docker-compose.yml 中配置 log rotate
```

### 12.2 性能優化

1. **資料庫優化**
   - 定期執行 ANALYZE
   - 創建必要的索引
   - 使用連接池

2. **快取優化**
   - 熱門數據使用 Redis 快取
   - 設置合理的過期時間

3. **前端優化**
   - 啟用 Gzip 壓縮
   - 使用 CDN
   - 圖片優化

### 12.3 安全建議

1. 定期更新依賴包
2. 使用強密碼和 JWT Secret
3. 啟用 HTTPS
4. 配置防火牆
5. 定期備份

---

## 附錄

### 目錄結構

```
B2BC/
├── api-server/           # NestJS 後端
│   ├── src/
│   │   ├── modules/      # 功能模組
│   │   │   ├── auth/    # 認證模組
│   │   │   ├── users/   # 用戶模組
│   │   │   ├── b2b/     # B2B 模組
│   │   │   ├── b2c/     # B2C 模組
│   │   │   ├── cart/    # 購物車模組
│   │   │   ├── bonus/   # 購物金模組
│   │   │   └── ...
│   │   └── main.ts
│   └── package.json
├── admin-web/           # React 前端
│   ├── src/
│   │   ├── pages/       # 頁面組件
│   │   ├── components/  # 共用組件
│   │   ├── services/    # API 服務
│   │   └── App.tsx
│   └── package.json
├── doc/                 # 文檔目錄
│   ├── deployment/      # 部署相關
│   ├── development/     # 開發相關
│   └── reports/         # 測試報告
└── docker-compose.yml   # Docker 配置
```

### 相關文檔

- [API 規格](./development/api-spec.md)
- [資料庫 Schema](./development/database-schema.md)
- [營運手冊](./operations-manual.md)
- [故障排除指南](./deliverables/13-troubleshooting-guide.md)

---

**文件版本**: 2.1.0  
**建立日期**: 2026-03-03  
**最後更新**: 2026-03-03
