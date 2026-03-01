#!/bin/bash

# 測試檔案清理腳本
# 清理舊的測試檔案和重複配置

set -e

echo "🧹 開始清理測試檔案與配置..."
echo "========================================="

# 備份當前狀態
BACKUP_DIR="backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"

echo "📦 建立備份目錄: $BACKUP_DIR"

# 1. 清理舊的測試腳本
TEST_SCRIPTS=(
    "start-test-env.sh"
    "test-api.py"
    "test-with-servers.py"
)

for script in "${TEST_SCRIPTS[@]}"; do
    if [ -f "$script" ]; then
        echo "📄 備份並移除: $script"
        mv "$script" "$BACKUP_DIR/"
    fi
done

# 2. 清理舊的 Docker 測試配置
if [ -f "docker-compose.test.yml" ]; then
    echo "🐳 備份並移除: docker-compose.test.yml"
    mv docker-compose.test.yml "$BACKUP_DIR/"
    
    # 建立新的測試配置範本
    cat > docker-compose.test.yml.template << 'EOF'
# 測試環境 Docker Compose 配置
# 請複製此檔案為 docker-compose.test.yml 並填入實際值

version: '3.8'

services:
  # 測試資料庫
  postgres-test:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: b2bc_test
      POSTGRES_USER: test_user
      POSTGRES_PASSWORD: test_password
    ports:
      - "5433:5432"
    volumes:
      - postgres_test_data:/var/lib/postgresql/data

  # 測試 Redis
  redis-test:
    image: redis:7-alpine
    ports:
      - "6380:6379"

volumes:
  postgres_test_data:
EOF
    echo "📄 建立新的測試配置範本: docker-compose.test.yml.template"
fi

# 3. 清理舊的 Flutter 測試檔案 (如果存在)
OLD_FLUTTER_DIRS=("admin_panel" "consumer_app" "leader_app" "supplier_app" "shared_lib")
for dir in "${OLD_FLUTTER_DIRS[@]}"; do
    if [ -d "$dir" ] && [ -d "$dir/test" ]; then
        echo "📱 備份 Flutter 測試檔案: $dir/test"
        mkdir -p "$BACKUP_DIR/$dir"
        mv "$dir/test" "$BACKUP_DIR/$dir/" 2>/dev/null || true
    fi
done

# 4. 檢查並清理重複的 Docker 檔案
DOCKER_FILES=("api-server/Dockerfile.test")
for dockerfile in "${DOCKER_FILES[@]}"; do
    if [ -f "$dockerfile" ]; then
        echo "🐳 備份並移除: $dockerfile"
        mkdir -p "$BACKUP_DIR/$(dirname "$dockerfile")"
        mv "$dockerfile" "$BACKUP_DIR/$(dirname "$dockerfile")/"
    fi
done

# 5. 清理臨時檔案
echo "🗑️  清理臨時檔案..."
find . -name "*.log" -type f -delete 2>/dev/null || true
find . -name "*.tmp" -type f -delete 2>/dev/null || true
find . -name "temp" -type d -exec rm -rf {} + 2>/dev/null || true

# 6. 檢查 Docker 容器
echo "🐳 檢查 Docker 容器狀態..."
docker ps -a --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep -E "(test|old)" || echo "未找到測試容器"

# 7. 建立清理報告
cat > "$BACKUP_DIR/cleanup-report.md" << EOF
# 測試檔案清理報告

## 清理時間
$(date)

## 備份目錄
$BACKUP_DIR

## 清理項目
1. 測試腳本檔案
2. 舊的 Docker 測試配置
3. Flutter 測試檔案
4. 重複的 Docker 檔案
5. 臨時檔案

## 注意事項
1. 所有清理的檔案已備份到 $BACKUP_DIR
2. 如需恢復檔案，請從備份目錄複製
3. 測試環境應使用新的 docker-compose.test.yml.template

## 建議
1. 定期執行清理腳本
2. 測試完成後立即清理測試容器
3. 使用版本控制管理測試配置
EOF

echo ""
echo "========================================="
echo "✅ 清理完成!"
echo ""
echo "📊 清理摘要:"
echo "   - 備份目錄: $BACKUP_DIR"
echo "   - 清理報告: $BACKUP_DIR/cleanup-report.md"
echo ""
echo "📝 後續步驟:"
echo "   1. 檢查備份目錄中的檔案"
echo "   2. 更新測試文件 (如果需要)"
echo "   3. 執行測試以驗證清理不影響功能"
echo ""
echo "🔧 可用指令:"
echo "   - 恢復檔案: cp -r $BACKUP_DIR/* ."
echo "   - 刪除備份: rm -rf $BACKUP_DIR"
echo "   - 檢查 Docker: docker ps -a"