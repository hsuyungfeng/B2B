# HTTPS 安全配置指南

## 概述
本文檔提供 Gemin 統購雲平台生產環境 HTTPS 安全配置指南，包括 Nginx 設定、HSTS 標頭、安全 Cookie 等傳輸安全措施。

## 1. Nginx 配置

### 基本 HTTPS 配置
```nginx
# /etc/nginx/sites-available/gemin-platform

# HTTP 重定向到 HTTPS
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

# HTTPS 主配置
server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    # SSL 憑證路徑
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # SSL 設定
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;

    # HSTS 標頭 (強制 HTTPS)
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;

    # 安全標頭
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Content-Security-Policy "default-src 'self' https:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' https: data:;" always;

    # PocketBase 反向代理
    location / {
        proxy_pass http://localhost:8090;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # WebSocket 支援
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }

    # 靜態檔案快取
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # 記錄檔
    access_log /var/log/nginx/gemin-access.log;
    error_log /var/log/nginx/gemin-error.log;
}
```

### Let's Encrypt 憑證安裝
```bash
# 安裝 certbot
sudo apt-get update
sudo apt-get install certbot python3-certbot-nginx

# 取得憑證
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# 設定自動更新
sudo certbot renew --dry-run
```

## 2. PocketBase 安全設定

### Cookie 安全設定
在 PocketBase 初始化時設定安全 Cookie：

```go
// main.go 或初始化程式碼
app.Settings().Cookie.Secure = true    // 僅限 HTTPS
app.Settings().Cookie.HttpOnly = true  // 禁止 JavaScript 存取
app.Settings().Cookie.SameSite = http.SameSiteStrictMode  // 嚴格同站策略
app.Settings().Cookie.MaxAge = 86400   // 24小時
```

### 環境變數設定
建立 `.env.production` 檔案：
```env
# HTTPS 設定
PB_COOKIE_SECURE=true
PB_COOKIE_HTTPONLY=true
PB_COOKIE_SAMESITE=strict

# 管理員設定
PB_ADMIN_EMAIL=admin@yourdomain.com
PB_ADMIN_PASSWORD=強密碼

# 資料庫設定
PB_DATABASE_URL=postgres://user:password@localhost:5432/gemin_prod

# 安全設定
PB_LOG_LEVEL=info
PB_HOOKS_ENABLED=true
```

## 3. Docker 生產配置

### docker-compose.production.yml
```yaml
version: '3.8'

services:
  nginx:
    image: nginx:alpine
    container_name: gemin-nginx
    restart: always
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/conf.d:/etc/nginx/conf.d
      - ./nginx/ssl:/etc/nginx/ssl
      - ./nginx/logs:/var/log/nginx
      - ./letsencrypt:/etc/letsencrypt
    networks:
      - gemin-network

  pocketbase:
    image: pocketbase/pocketbase:latest
    container_name: gemin-pocketbase
    restart: always
    environment:
      - PB_DATABASE_URL=postgres://gemin_prod:${DB_PASSWORD}@postgres:5432/gemin_prod
      - PB_COOKIE_SECURE=true
      - PB_COOKIE_HTTPONLY=true
    volumes:
      - ./pb_data:/pb_data
      - ./pb_migrations:/pb_migrations
    networks:
      - gemin-network
    depends_on:
      - postgres

  postgres:
    image: postgres:15-alpine
    container_name: gemin-postgres
    restart: always
    environment:
      - POSTGRES_DB=gemin_prod
      - POSTGRES_USER=gemin_prod
      - POSTGRES_PASSWORD=${DB_PASSWORD}
    volumes:
      - ./postgres_data:/var/lib/postgresql/data
      - ./postgres_backup:/backup
    networks:
      - gemin-network

networks:
  gemin-network:
    driver: bridge
```

## 4. 安全測試與驗證

### SSL 測試工具
```bash
# 測試 SSL 配置
curl -I https://yourdomain.com
openssl s_client -connect yourdomain.com:443 -servername yourdomain.com

# 使用 SSL Labs 測試
# 訪問 https://www.ssllabs.com/ssltest/

# 檢查安全標頭
curl -I https://yourdomain.com | grep -i "strict-transport-security"
curl -I https://yourdomain.com | grep -i "x-frame-options"
```

### 自動化安全掃描
```bash
# 使用 nmap 掃描
nmap --script ssl-enum-ciphers -p 443 yourdomain.com

# 使用 testssl.sh
./testssl.sh yourdomain.com
```

## 5. 監控與維護

### 憑證到期監控
```bash
# 檢查憑證到期日
openssl x509 -in /etc/letsencrypt/live/yourdomain.com/fullchain.pem -noout -dates

# 設定監控提醒
# 在 crontab 中加入
0 0 * * * certbot renew --quiet && systemctl reload nginx
```

### 安全日誌監控
```bash
# 監控 Nginx 存取日誌
tail -f /var/log/nginx/gemin-access.log | grep -E "(404|500|403|401)"

# 監控 PocketBase 日誌
docker logs -f gemin-pocketbase 2>&1 | grep -E "(error|warn|auth)"
```

## 6. 緊急應變程序

### 憑證更新失敗
1. 手動更新憑證：`certbot renew --force-renewal`
2. 檢查 Nginx 配置：`nginx -t`
3. 重新載入 Nginx：`systemctl reload nginx`

### 安全漏洞應變
1. 立即更新 Nginx 和 PocketBase 到最新版本
2. 檢查並套用安全修補程式
3. 重新啟動服務
4. 監控異常活動

---

**最後更新**: 2026-02-20  
**負責團隊**: 平台運維團隊  
**審核狀態**: 待上線前審核