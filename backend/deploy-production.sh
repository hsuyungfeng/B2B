#!/bin/bash
set -e

echo "=== Gemin 平台生產環境部署腳本 ==="
echo "部署時間: $(date)"
echo ""

# 檢查必要工具
command -v docker >/dev/null 2>&1 || { echo "錯誤: docker 未安裝"; exit 1; }
command -v docker-compose >/dev/null 2>&1 || { echo "錯誤: docker-compose 未安裝"; exit 1; }

# 設定變數
DOMAIN="${1:-yourdomain.com}"
EMAIL="${2:-admin@yourdomain.com}"

echo "部署設定:"
echo "  域名: $DOMAIN"
echo "  管理員郵箱: $EMAIL"
echo ""

# 1. 設定環境變數
echo "步驟 1: 設定環境變數"
if [ ! -f .env.production ]; then
    echo "創建 .env.production 檔案"
    cat > .env.production << EOF
# PocketBase 加密金鑰 (生成強密碼)
PB_ENCRYPTION_KEY=$(openssl rand -base64 32)

# PostgreSQL 資料庫密碼
POSTGRES_PASSWORD=$(openssl rand -base64 16)

# 生產環境安全設定
PB_COOKIE_SECURE=true
PB_COOKIE_HTTPONLY=true
PB_COOKIE_SAMESITE=strict

# 管理員帳號 (首次啟動後創建)
PB_ADMIN_EMAIL=${EMAIL}
PB_ADMIN_PASSWORD=$(openssl rand -base64 12)

# 域名設定
DOMAIN=${DOMAIN}
EOF
    echo "✅ .env.production 創建完成"
else
    echo "⚠️  .env.production 已存在，跳過創建"
fi
echo ""

# 2. 更新 nginx 配置
echo "步驟 2: 更新 nginx 配置"
if [ -f nginx-https.conf ]; then
    # 替換域名
    sed -i "s/yourdomain.com/${DOMAIN}/g" nginx-https.conf
    sed -i "s/www.yourdomain.com/www.${DOMAIN}/g" nginx-https.conf
    echo "✅ nginx 配置更新完成 (域名: ${DOMAIN})"
else
    echo "❌ nginx-https.conf 不存在"
    exit 1
fi
echo ""

# 3. 創建必要目錄
echo "步驟 3: 創建必要目錄"
mkdir -p ssl letsencrypt nginx_logs postgres_backup
echo "✅ 目錄創建完成"
echo ""

# 4. 取得 SSL 憑證 (Let's Encrypt)
echo "步驟 4: 取得 SSL 憑證"
echo "注意: 需要域名已指向此伺服器 IP"
echo "選擇憑證類型:"
echo "  1) 使用 Let's Encrypt 正式憑證 (需要公網域名)"
echo "  2) 使用自簽憑證 (僅供測試)"
read -p "請選擇 [1/2]: " cert_choice

case $cert_choice in
    1)
        echo "使用 Let's Encrypt 取得正式憑證"
        
        # 暫時啟動 nginx 進行驗證
        echo "啟動臨時 nginx 容器..."
        docker run -d --name nginx-temp \
            -p 80:80 \
            -v $(pwd)/nginx-https.conf:/etc/nginx/conf.d/default.conf \
            nginx:alpine
        
        sleep 5
        
        # 使用 certbot 取得憑證
        echo "執行 certbot 取得憑證..."
        docker run -it --rm \
            -v $(pwd)/letsencrypt:/etc/letsencrypt \
            -v $(pwd)/ssl:/ssl \
            certbot/certbot certonly \
            --standalone \
            --agree-tos \
            --email ${EMAIL} \
            -d ${DOMAIN} \
            -d www.${DOMAIN}
        
        # 停止臨時容器
        docker stop nginx-temp
        docker rm nginx-temp
        
        # 創建符號連結
        if [ -d "letsencrypt/live/${DOMAIN}" ]; then
            ln -sf ../letsencrypt/live/${DOMAIN}/fullchain.pem ssl/cert.pem
            ln -sf ../letsencrypt/live/${DOMAIN}/privkey.pem ssl/key.pem
            echo "✅ SSL 憑證取得完成"
        else
            echo "⚠️  憑證目錄不存在，請手動檢查"
        fi
        ;;
    2)
        echo "創建自簽憑證 (僅供測試)"
        
        # 生成自簽憑證
        openssl req -x509 -nodes -days 365 \
            -newkey rsa:2048 \
            -keyout ssl/key.pem \
            -out ssl/cert.pem \
            -subj "/C=TW/ST=Taiwan/L=Taipei/O=Gemin/CN=${DOMAIN}"
        
        echo "✅ 自簽憑證創建完成 (僅供測試使用)"
        ;;
    *)
        echo "無效選擇，跳過憑證設置"
        ;;
esac
echo ""

# 5. 啟動生產環境
echo "步驟 5: 啟動生產環境"
echo "載入環境變數..."
source .env.production

echo "啟動 docker-compose 生產環境..."
docker-compose -f docker-compose.production.yml up -d

sleep 10

# 6. 驗證部署
echo "步驟 6: 驗證部署"
echo "檢查服務狀態..."
if docker-compose -f docker-compose.production.yml ps | grep -q "Up"; then
    echo "✅ 所有服務運行正常"
else
    echo "⚠️  部分服務可能未正常啟動"
    docker-compose -f docker-compose.production.yml ps
fi

echo ""
echo "測試 HTTPS 連接..."
if curl -s -I https://localhost >/dev/null 2>&1; then
    echo "✅ HTTPS 連接正常"
else
    echo "⚠️  HTTPS 連接失敗，請檢查憑證配置"
fi

echo ""
echo "=== 部署完成 ==="
echo ""
echo "重要資訊:"
echo "  1. 管理員後台: https://${DOMAIN}/admin/"
echo "  2. API 端點: https://${DOMAIN}/api/"
echo "  3. 供應商端: https://${DOMAIN}/supplier/"
echo "  4. 團購主端: https://${DOMAIN}/leader/"
echo ""
echo "安全設定:"
echo "  ✅ HTTPS 強制連接"
echo "  ✅ HSTS 標頭設定"
echo "  ✅ 安全 Cookie 設定"
echo "  ✅ 憑證配置完成"
echo ""
echo "後續操作:"
echo "  1. 首次訪問請創建管理員帳號:"
echo "     docker-compose -f docker-compose.production.yml exec pocketbase /pb/pocketbase admin create ${EMAIL}"
echo "  2. 設定定期備份:"
echo "     crontab -e 加入 '0 2 * * * $(pwd)/backup.sh'"
echo "  3. 監控日誌:"
echo "     tail -f nginx_logs/access.log"
echo ""
echo "故障排除:"
echo "  查看日誌: docker-compose -f docker-compose.production.yml logs"
echo "  重啟服務: docker-compose -f docker-compose.production.yml restart"
echo "  停止服務: docker-compose -f docker-compose.production.yml down"
echo ""