#!/bin/bash

# 環境變數檢查腳本
# 用於檢查生產環境變數是否已正確設定

set -e

echo "🔍 檢查 B2BC 平台生產環境變數..."
echo "========================================="

# 檢查必要的環境變數檔案
ENV_FILES=(".env.production")

for env_file in "${ENV_FILES[@]}"; do
    if [ -f "$env_file" ]; then
        echo "✅ 找到環境變數檔案: $env_file"
        
        # 檢查檔案權限
        perms=$(stat -c "%a" "$env_file")
        if [ "$perms" != "600" ]; then
            echo "⚠️  警告: $env_file 權限應為 600 (目前: $perms)"
            echo "   執行: chmod 600 $env_file"
        fi
    else
        echo "❌ 找不到環境變數檔案: $env_file"
        echo "   請從 .env.production.template 建立: cp .env.production.template .env.production"
        exit 1
    fi
done

echo ""
echo "📋 檢查必要的環境變數..."

# 載入環境變數
if [ -f .env.production ]; then
    # 安全地載入環境變數，避免執行命令
    while IFS='=' read -r key value || [ -n "$key" ]; do
        # 跳過註解和空行
        [[ $key =~ ^#.*$ ]] && continue
        [[ -z $key ]] && continue
        
        # 移除前後空白
        key=$(echo "$key" | xargs)
        value=$(echo "$value" | xargs)
        
        # 檢查是否為預設值
        if [[ "$value" == *"ChangeThis"* ]] || [[ "$value" == *"your_"* ]] || [[ "$value" == *"example"* ]]; then
            echo "⚠️  警告: $key 使用預設值或範例值"
        fi
    done < .env.production
fi

# 檢查關鍵環境變數
CRITICAL_VARS=(
    "POSTGRES_PASSWORD"
    "DB_PASSWORD" 
    "REDIS_PASSWORD"
    "JWT_SECRET"
    "GRAFANA_ADMIN_PASSWORD"
)

echo ""
echo "🔐 檢查關鍵安全變數..."

for var in "${CRITICAL_VARS[@]}"; do
    if grep -q "^$var=" .env.production 2>/dev/null; then
        value=$(grep "^$var=" .env.production | cut -d'=' -f2-)
        
        # 檢查密碼強度
        if [ ${#value} -lt 12 ]; then
            echo "❌ $var: 密碼太短 (${#value} 字元)，應至少 12 字元"
        elif [[ "$value" == *"ChangeThis"* ]] || [[ "$value" == *"password"* ]] || [[ "$value" == *"123"* ]]; then
            echo "⚠️  $var: 使用弱密碼或預設密碼"
        else
            echo "✅ $var: 已設定"
        fi
    else
        echo "❌ $var: 未設定"
    fi
done

echo ""
echo "📊 檢查資料庫連線設定..."

DB_VARS=("DB_HOST" "DB_PORT" "DB_USERNAME" "DB_DATABASE")
for var in "${DB_VARS[@]}"; do
    if grep -q "^$var=" .env.production 2>/dev/null; then
        value=$(grep "^$var=" .env.production | cut -d'=' -f2-)
        echo "✅ $var=$value"
    else
        echo "❌ $var: 未設定"
    fi
done

echo ""
echo "🌐 檢查 API 設定..."

API_VARS=("API_BASE_URL" "CORS_ORIGIN" "VITE_API_URL")
for var in "${API_VARS[@]}"; do
    if grep -q "^$var=" .env.production 2>/dev/null; then
        value=$(grep "^$var=" .env.production | cut -d'=' -f2-)
        echo "✅ $var=$value"
    else
        echo "⚠️  $var: 未設定 (使用預設值)"
    fi
done

echo ""
echo "========================================="
echo "📝 建議事項:"
echo "1. 定期更換所有密碼 (建議每90天)"
echo "2. 啟用資料庫 SSL 連線 (設定 DB_SSL=true)"
echo "3. 設定適當的 CORS_ORIGIN 限制"
echo "4. 啟用 API 速率限制"
echo "5. 定期備份環境變數檔案"
echo ""
echo "✅ 環境變數檢查完成"
echo "   如需詳細安全建議，請參考 doc/security-configuration-guide.md"