#!/bin/bash

# 檢查環境文件腳本
echo "檢查 B2BC 平台環境文件..."

# 檢查根目錄環境文件
echo "=== 根目錄環境文件 ==="
if [ -f ".env.example" ]; then
    echo "✓ .env.example 存在"
    echo "  行數: $(wc -l < .env.example)"
else
    echo "✗ .env.example 不存在"
fi

if [ -f ".env.production.template" ]; then
    echo "✓ .env.production.template 存在"
    echo "  行數: $(wc -l < .env.production.template)"
else
    echo "✗ .env.production.template 不存在"
fi

if [ -f ".env.production" ]; then
    echo "✓ .env.production 存在"
    echo "  行數: $(wc -l < .env.production)"
    echo "  警告：此文件包含敏感信息，不應提交到版本控制"
else
    echo "✗ .env.production 不存在"
fi

if [ -f ".env.production.secure" ]; then
    echo "✓ .env.production.secure 存在"
    echo "  行數: $(wc -l < .env.production.secure)"
else
    echo "✗ .env.production.secure 不存在"
fi

# 檢查 API 伺服器環境文件
echo ""
echo "=== API 伺服器環境文件 ==="
if [ -f "api-server/.env.example" ]; then
    echo "✓ api-server/.env.example 存在"
    echo "  行數: $(wc -l < api-server/.env.example)"
else
    echo "✗ api-server/.env.example 不存在"
fi

if [ -f "api-server/.env.production" ]; then
    echo "✓ api-server/.env.production 存在"
    echo "  行數: $(wc -l < api-server/.env.production)"
else
    echo "✗ api-server/.env.production 不存在"
fi

# 檢查 README 文件
echo ""
echo "=== README 文件 ==="
if [ -f "README.md" ]; then
    echo "✓ README.md 存在"
    echo "  行數: $(wc -l < README.md)"
else
    echo "✗ README.md 不存在"
fi

if [ -f "api-server/README.md" ]; then
    echo "✓ api-server/README.md 存在"
    echo "  行數: $(wc -l < api-server/README.md)"
else
    echo "✗ api-server/README.md 不存在"
fi

if [ -f "admin-web/README.md" ]; then
    echo "✓ admin-web/README.md 存在"
    echo "  行數: $(wc -l < admin-web/README.md)"
else
    echo "✗ admin-web/README.md 不存在"
fi

# 檢查關鍵變數
echo ""
echo "=== 環境變數檢查 ==="
echo "檢查 .env.example 中的關鍵變數:"
grep -E "^(POSTGRES_|DB_|REDIS_|JWT_|NODE_ENV|PORT|LOG_LEVEL)" .env.example || echo "未找到關鍵變數"

echo ""
echo "檢查 .env.production.template 中的關鍵變數:"
grep -E "^(POSTGRES_|DB_|REDIS_|JWT_|NODE_ENV|PORT|LOG_LEVEL)" .env.production.template || echo "未找到關鍵變數"

echo ""
echo "=== 安全檢查 ==="
echo "檢查 .env.production 是否在 .gitignore 中:"
if grep -q "\.env\.production" .gitignore; then
    echo "✓ .env.production 在 .gitignore 中"
else
    echo "✗ .env.production 不在 .gitignore 中"
fi

echo ""
echo "檢查是否有硬編碼的敏感信息:"
if grep -q "password_123\|secret_key_here" .env.production; then
    echo "⚠️  警告：.env.production 中包含示例密碼，請在生產環境中更換"
else
    echo "✓ .env.production 中沒有示例密碼"
fi

echo ""
echo "環境文件檢查完成！"