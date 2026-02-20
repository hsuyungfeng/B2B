#!/bin/bash
set -e

echo "=== 測試 Nginx 配置 ==="
echo ""

# 檢查 nginx 配置檔案
CONFIG_FILES=("nginx.conf" "nginx-https.conf")

for config in "${CONFIG_FILES[@]}"; do
    if [ -f "$config" ]; then
        echo "測試配置檔案: $config"
        
        # 使用 docker 測試 nginx 配置語法
        if docker run --rm -v $(pwd):/config nginx:alpine nginx -c "/config/$config" -t 2>&1 | grep -q "syntax is ok"; then
            echo "  ✅ 配置語法正確"
        else
            echo "  ❌ 配置語法錯誤"
            docker run --rm -v $(pwd):/config nginx:alpine nginx -c "/config/$config" -t
        fi
    else
        echo "⚠️  配置檔案不存在: $config"
    fi
    echo ""
done

# 測試 SSL 憑證（如果存在）
echo "檢查 SSL 憑證:"
if [ -f "ssl/cert.pem" ] && [ -f "ssl/key.pem" ]; then
    echo "  ✅ SSL 憑證存在"
    
    # 檢查憑證有效性
    if openssl x509 -in ssl/cert.pem -noout -subject 2>/dev/null; then
        echo "  ✅ SSL 憑證有效"
    else
        echo "  ⚠️  SSL 憑證可能無效"
    fi
else
    echo "  ⚠️  SSL 憑證不存在 (運行 deploy-production.sh 創建)"
fi

echo ""
echo "=== 配置測試完成 ==="
echo "建議:"
echo "  1. 生產環境使用: nginx-https.conf"
echo "  2. 開發環境使用: nginx.conf"
echo "  3. 運行 ./deploy-production.sh 進行完整部署"