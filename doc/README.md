# Gemin 統購雲平台 - 生產環境部署指南

> **專案代號**: Gemin  
> **版本**: 1.0.0  
> **最後更新**: 2026-02-20  
> **文件狀態**: 生產就緒

---

## 📋 目錄

- [專案概述](#專案概述)
- [系統需求](#系統需求)
- [前置準備](#前置準備)
- [部署步驟](#部署步驟)
- [安全配置](#安全配置)
- [維護與監控](#維護與監控)
- [故障排除](#故障排除)
- [常見問題](#常見問題)

---

## 🏗️ 專案概述

Gemin 統購雲平台是一個三端 B2B2C 團購平台，包含：

1. **供應商端** (`supplier_app/`) - 商品上架、訂單管理
2. **團購主端** (`leader_app/`) - 上游選品、下游銷售
3. **消費者端** (`consumer_app/`) - 商品瀏覽、下單購買
4. **管理後台** (`admin_panel/`) - 平台管理、數據分析
5. **後端服務** (`backend/`) - PocketBase API 服務

### 技術架構

- **後端**: PocketBase v0.36.3 (Go)
- **資料庫**: PostgreSQL 15 + PostGIS 擴展
- **前端**: Flutter (Dart) 跨平台應用
- **反向代理**: Nginx + HTTPS
- **容器化**: Docker + Docker Compose
- **緩存**: Redis

---

## ⚙️ 系統需求

### 伺服器規格

| 項目 | 最低需求 | 建議規格 |
|------|----------|----------|
| 作業系統 | Ubuntu 20.04+ | Ubuntu 22.04 LTS |
| CPU | 2 核心 | 4 核心以上 |
| 記憶體 | 4 GB | 8 GB 以上 |
| 儲存空間 | 50 GB | 100 GB SSD |
| 網路頻寬 | 10 Mbps | 100 Mbps 以上 |

### 軟體需求

```bash
# 必須安裝的軟體
- Docker 20.10+
- Docker Compose 2.0+
- Git 2.30+
- curl/wget
- openssl

# 可選軟體（部署腳本會自動安裝）
- certbot (Let's Encrypt 憑證)
- postgresql-client (資料庫管理)
```

### 網路需求

- **開放端口**: 80 (HTTP), 443 (HTTPS)
- **域名**: 已註冊的域名（支援 HTTPS）
- **DNS 設定**: 域名指向伺服器 IP
- **防火牆**: 允許 80/443 端口存取

---

## 🔧 前置準備

### 1. 伺服器初始化

```bash
# 更新系統
sudo apt update && sudo apt upgrade -y

# 安裝必要工具
sudo apt install -y curl wget git openssl

# 安裝 Docker
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER

# 安裝 Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/download/v2.24.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# 重啟 shell 或登出重新登入以套用變更
```

### 2. 專案下載

```bash
# 下載專案（使用 Git）
cd /opt
sudo git clone https://github.com/your-org/gemin-platform.git
cd gemin-platform

# 或使用壓縮檔
wget https://your-domain.com/releases/gemin-v1.0.0.tar.gz
tar -xzf gemin-v1.0.0.tar.gz
cd gemin-v1.0.0
```

### 3. 設定檔案權限

```bash
# 設定目錄權限
chmod +x backend/*.sh
sudo chown -R $USER:$USER .

# 建立必要目錄
mkdir -p backend/ssl backend/letsencrypt backend/nginx_logs backend/postgres_backup backend/backups
```

### 4. 域名準備

1. **購買域名**: 如 `yourdomain.com`
2. **DNS 設定**: 
   - A 記錄: `yourdomain.com` → 伺服器 IP
   - A 記錄: `www.yourdomain.com` → 伺服器 IP
3. **驗證連通性**:
   ```bash
   ping yourdomain.com
   nslookup yourdomain.com
   ```

---

## 🚀 部署步驟

### 方法一：自動化部署腳本（推薦）

```bash
# 進入後端目錄
cd backend

# 執行部署腳本
./deploy-production.sh yourdomain.com admin@yourdomain.com
```

部署腳本會引導您完成以下步驟：

1. **設定環境變數**
2. **選擇 SSL 憑證類型**
3. **取得 SSL 憑證**
4. **啟動所有服務**
5. **驗證部署結果**

### 方法二：手動部署

#### 步驟 1：設定環境變數

```bash
cd backend

# 建立生產環境設定檔
cat > .env.production << EOF
# PocketBase 加密金鑰（自動生成）
PB_ENCRYPTION_KEY=$(openssl rand -base64 32)

# PostgreSQL 資料庫密碼（自動生成）
POSTGRES_PASSWORD=$(openssl rand -base64 16)

# 生產環境安全設定
PB_COOKIE_SECURE=true
PB_COOKIE_HTTPONLY=true
PB_COOKIE_SAMESITE=strict

# 管理員帳號
PB_ADMIN_EMAIL=admin@yourdomain.com
PB_ADMIN_PASSWORD=$(openssl rand -base64 12)

# 域名設定
DOMAIN=yourdomain.com
EOF
```

#### 步驟 2：更新 Nginx 配置

```bash
# 替換域名設定
sed -i "s/yourdomain.com/yourdomain.com/g" nginx-https.conf
sed -i "s/www.yourdomain.com/www.yourdomain.com/g" nginx-https.conf
```

#### 步驟 3：取得 SSL 憑證

**選項 A：使用 Let's Encrypt（正式環境）**

```bash
# 安裝 certbot
sudo apt install -y certbot python3-certbot-nginx

# 取得憑證（需要域名已指向伺服器）
sudo certbot certonly --standalone \
  --agree-tos --email admin@yourdomain.com \
  -d yourdomain.com -d www.yourdomain.com

# 建立符號連結
ln -sf ../letsencrypt/live/yourdomain.com/fullchain.pem ssl/cert.pem
ln -sf ../letsencrypt/live/yourdomain.com/privkey.pem ssl/key.pem
```

**選項 B：使用自簽憑證（測試環境）**

```bash
# 生成自簽憑證
openssl req -x509 -nodes -days 365 \
  -newkey rsa:2048 \
  -keyout ssl/key.pem \
  -out ssl/cert.pem \
  -subj "/C=TW/ST=Taiwan/L=Taipei/O=Gemin/CN=yourdomain.com"
```

#### 步驟 4：啟動服務

```bash
# 載入環境變數
source .env.production

# 啟動生產環境
docker-compose -f docker-compose.production.yml up -d

# 等待服務啟動
sleep 15

# 檢查服務狀態
docker-compose -f docker-compose.production.yml ps
```

#### 步驟 5：建立管理員帳號

```bash
# 創建 PocketBase 管理員
docker-compose -f docker-compose.production.yml exec pocketbase \
  /pb/pocketbase admin create admin@yourdomain.com
# 輸入密碼：從 .env.production 中的 PB_ADMIN_PASSWORD
```

#### 步驟 6：驗證部署

```bash
# 測試 HTTPS 連接
curl -I https://yourdomain.com

# 測試 API 健康檢查
curl https://yourdomain.com/health

# 測試管理後台
curl -I https://yourdomain.com/admin/
```

---

## 🔒 安全配置

### 1. HTTPS 強制連接

Nginx 自動將 HTTP 重定向到 HTTPS：
```nginx
# nginx-https.conf:11-13
server {
    listen 80;
    return 301 https://$server_name$request_uri;
}
```

### 2. HSTS 標頭

強制瀏覽器使用 HTTPS：
```nginx
# nginx-https.conf:36
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
```

### 3. 安全標頭

```nginx
# nginx-https.conf:38-43
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Content-Security-Policy "default-src 'self' https:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' https: data:;" always;
```

### 4. 安全 Cookie 設定

```yaml
# docker-compose.production.yml:14-16
environment:
  - PB_COOKIE_SECURE=true      # 僅限 HTTPS
  - PB_COOKIE_HTTPONLY=true    # 禁止 JavaScript 存取
  - PB_COOKIE_SAMESITE=strict  # 嚴格同站策略
```

### 5. TLS 安全配置

```nginx
# nginx-https.conf:29-35
ssl_protocols TLSv1.2 TLSv1.3;
ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
ssl_prefer_server_ciphers off;
ssl_session_cache shared:SSL:10m;
ssl_session_timeout 10m;
```

### 6. 網絡安全

```yaml
# docker-compose.production.yml:6-8
ports:
  - "127.0.0.1:8090:8090"  # PocketBase 僅限本地訪問
  - "127.0.0.1:5432:5432"  # PostgreSQL 僅限本地訪問
  - "127.0.0.1:6379:6379"  # Redis 僅限本地訪問
```

### 7. 定期安全更新

```bash
# 設定自動安全更新
sudo apt install -y unattended-upgrades
sudo dpkg-reconfigure --priority=low unattended-upgrades

# 設定 Docker 安全掃描
docker scan gemin-pocketbase
```

---

## 🛠️ 維護與監控

### 1. 資料備份

使用自動備份腳本：
```bash
cd backend

# 手動執行備份
./backup.sh

# 設定每日自動備份 (cron)
crontab -e
# 加入以下行：
0 2 * * * /opt/gemin-platform/backend/backup.sh >> /opt/gemin-platform/backend/backup.log 2>&1
```

備份內容包括：
- PostgreSQL 資料庫完整備份
- PocketBase 資料目錄
- SSL 憑證檔案
- Nginx 日誌檔案
- 環境設定檔案

### 2. 日誌監控

```bash
# 即時監控 Nginx 存取日誌
tail -f backend/nginx_logs/access.log

# 監控錯誤日誌
tail -f backend/nginx_logs/error.log

# 監控 PocketBase 日誌
docker-compose -f backend/docker-compose.production.yml logs -f pocketbase

# 監控 PostgreSQL 日誌
docker-compose -f backend/docker-compose.production.yml logs -f postgres
```

### 3. 系統監控

```bash
# 檢查服務狀態
docker-compose -f backend/docker-compose.production.yml ps

# 檢查系統資源使用
docker stats

# 檢查資料庫連線
docker-compose -f backend/docker-compose.production.yml exec postgres \
  psql -U gemin -d gemin -c "SELECT count(*) FROM pg_stat_activity;"

# 檢查磁碟空間
df -h
du -sh backend/backups/
```

### 4. 憑證更新（Let's Encrypt）

Let's Encrypt 憑證有效期限為 90 天，自動續訂：

```bash
# 測試續訂
sudo certbot renew --dry-run

# 設定自動續訂 (cron)
crontab -e
# 加入以下行：
0 3 * * * certbot renew --quiet && docker-compose -f /opt/gemin-platform/backend/docker-compose.production.yml restart nginx
```

### 5. 服務重啟與更新

```bash
# 重啟所有服務
cd backend
docker-compose -f docker-compose.production.yml restart

# 停止服務
docker-compose -f docker-compose.production.yml down

# 啟動服務
docker-compose -f docker-compose.production.yml up -d

# 更新服務（重新拉取映像）
docker-compose -f docker-compose.production.yml pull
docker-compose -f docker-compose.production.yml up -d
```

### 6. 性能監控指標

| 指標 | 檢查命令 | 正常範圍 |
|------|----------|----------|
| 系統負載 | `uptime` | < 核心數 × 0.7 |
| 記憶體使用 | `free -m` | 可用 > 總量 × 20% |
| 磁碟使用 | `df -h` | 使用率 < 80% |
| 網路連線 | `ss -tn` | ESTAB < 1000 |
| Docker 狀態 | `docker ps` | 所有容器運行中 |
| 資料庫連線 | PostgreSQL 查詢 | 活動連線 < 100 |

---

## 🔍 故障排除

### 1. 服務無法啟動

**症狀**: `docker-compose up -d` 失敗

**檢查步驟**:
```bash
# 檢查 Docker 服務狀態
sudo systemctl status docker

# 檢查日誌
docker-compose -f docker-compose.production.yml logs

# 檢查端口衝突
sudo netstat -tulpn | grep -E ":80|:443|:8090"

# 檢查配置語法
./test-nginx-config.sh
```

### 2. HTTPS 憑證問題

**症狀**: 瀏覽器顯示「不安全」或憑證錯誤

**解決方法**:
```bash
# 檢查憑證檔案
ls -la backend/ssl/
openssl x509 -in backend/ssl/cert.pem -noout -text | head -20

# 重新取得憑證
sudo certbot renew --force-renewal

# 重啟 Nginx
docker-compose -f backend/docker-compose.production.yml restart nginx
```

### 3. 資料庫連線問題

**症狀**: API 返回資料庫錯誤

**解決方法**:
```bash
# 檢查 PostgreSQL 容器狀態
docker-compose -f backend/docker-compose.production.yml ps postgres

# 檢查日誌
docker-compose -f backend/docker-compose.production.yml logs postgres

# 嘗試連線測試
docker-compose -f backend/docker-compose.production.yml exec postgres \
  psql -U gemin -d gemin -c "SELECT 1;"

# 檢查資料庫檔案權限
docker-compose -f backend/docker-compose.production.yml exec postgres ls -la /var/lib/postgresql/data/
```

### 4. PocketBase 啟動失敗

**症狀**: PocketBase 容器不斷重啟

**解決方法**:
```bash
# 檢查詳細日誌
docker-compose -f backend/docker-compose.production.yml logs pocketbase --tail=100

# 檢查資料目錄權限
ls -la backend/pb_data/

# 嘗試重置（警告：會清除資料）
docker-compose -f backend/docker-compose.production.yml down -v
docker-compose -f backend/docker-compose.production.yml up -d
```

### 5. Nginx 配置錯誤

**症狀**: 502 Bad Gateway 或 404 Not Found

**解決方法**:
```bash
# 檢查 Nginx 配置語法
docker run --rm -v $(pwd):/config nginx:alpine nginx -c "/config/nginx-https.conf" -t

# 檢查 Nginx 日誌
tail -f backend/nginx_logs/error.log

# 檢查後端服務是否運行
curl http://localhost:8090/api/health

# 重新載入配置
docker-compose -f backend/docker-compose.production.yml restart nginx
```

### 6. 性能問題

**症狀**: 網站載入緩慢，API 回應時間長

**解決方法**:
```bash
# 檢查系統資源
top
htop

# 檢查資料庫性能
docker-compose -f backend/docker-compose.production.yml exec postgres \
  psql -U gemin -d gemin -c "SELECT * FROM pg_stat_activity WHERE state != 'idle';"

# 檢查 Nginx 存取日誌中的慢請求
tail -f backend/nginx_logs/access.log | grep -E "5[0-9]{2}|4[0-9]{2}"

# 增加 Nginx 緩存設定
# 編輯 backend/nginx-https.conf 中的緩存配置
```

### 7. 備份失敗

**症狀**: `backup.sh` 執行失敗

**解決方法**:
```bash
# 檢查磁碟空間
df -h

# 檢查目錄權限
ls -la backend/backups/

# 手動測試備份
cd backend
./backup.sh 2>&1 | tee backup-debug.log

# 檢查 PostgreSQL 備份權限
docker-compose -f docker-compose.production.yml exec postgres whoami
```

---

## ❓ 常見問題

### Q1: 需要多少伺服器資源？
**A**: 小型部署建議 4GB RAM + 2 CPU 核心，中型部署建議 8GB RAM + 4 CPU 核心。每增加 1000 用戶需增加 1GB RAM。

### Q2: 如何擴展服務？
**A**: 
1. **垂直擴展**: 增加伺服器規格
2. **水平擴展**: 
   - 增加 PocketBase 實例（需配置負載均衡）
   - 增加 PostgreSQL 讀取副本
   - 使用 Redis 集群

### Q3: 如何遷移到新伺服器？
**A**:
1. 在新伺服器執行完整部署
2. 從舊伺服器執行備份
3. 將備份檔案傳輸到新伺服器
4. 恢復資料庫和檔案
5. 更新 DNS 指向新伺服器

### Q4: 如何更新應用程式版本？
**A**:
```bash
# 1. 備份當前系統
cd backend && ./backup.sh

# 2. 停止服務
docker-compose -f docker-compose.production.yml down

# 3. 更新程式碼
git pull origin main

# 4. 重建映像
docker-compose -f docker-compose.production.yml build

# 5. 啟動服務
docker-compose -f docker-compose.production.yml up -d
```

### Q5: 如何設定自訂域名？
**A**: 修改 `backend/nginx-https.conf` 中的 `server_name` 設定，並重新執行部署腳本。

### Q6: 如何啟用電子郵件功能？
**A**: 在 `.env.production` 中加入 SMTP 設定：
```bash
PB_SMTP_HOST=smtp.gmail.com
PB_SMTP_PORT=587
PB_SMTP_USERNAME=your-email@gmail.com
PB_SMTP_PASSWORD=your-app-password
PB_SMTP_FROM_NAME=Gemin Platform
PB_SMTP_FROM_ADDRESS=noreply@yourdomain.com
```

### Q7: 如何設定自動化測試？
**A**: 使用內建測試腳本：
```bash
# API 測試
cd backend && python3 verify_collections_access.py

# 配置測試
./test-nginx-config.sh

# 端到端測試
./run_uat_test_admin.py
```

### Q8: 如何監控系統安全？
**A**:
1. 啟用 fail2ban 防止暴力破解
2. 設定日誌監控警報
3. 定期執行安全掃描
4. 啟用防火牆限制存取

---

## 📞 支援與聯絡

### 文件資源
- [完整技術文件](doc/)
- [安全審計報告](doc/security-audit-phase9.md)
- [部署配置指南](doc/deployment/https-security-config.md)
- [資料庫遷移計劃](doc/deployment/production-postgresql-migration-plan.md)

### 緊急聯絡
- **技術問題**: 查看故障排除章節
- **安全問題**: 立即停止服務並檢查日誌
- **資料遺失**: 使用最近備份恢復

### 社群支援
- GitHub Issues: 提交技術問題
- 電子郵件: support@yourdomain.com
- 技術論壇: forum.yourdomain.com

---

## 📄 授權與版權

© 2026 Gemin 統購雲平台。保留所有權利。

本文件內容僅供部署參考，實際部署時請根據環境調整配置。建議在生產環境部署前進行完整的測試環境驗證。

---

**最後更新**: 2026-02-20  
**文件版本**: 1.0.0  
**部署狀態**: ✅ 生產就緒  
**安全等級**: 🔒 企業級安全配置
