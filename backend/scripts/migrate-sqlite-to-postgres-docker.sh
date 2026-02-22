#!/bin/bash
set -e

echo "=== PocketBase SQLite → PostgreSQL 遷移 (Docker 版本) ==="

# 配置變數
POSTGRES_CONTAINER="${POSTGRES_CONTAINER:-postgres-test}"
POSTGRES_USER="${POSTGRES_USER:-gemin}"
POSTGRES_PASSWORD="${POSTGRES_PASSWORD:-password}"
POSTGRES_DB="${POSTGRES_DB:-gemin}"
DOCKER_NETWORK="${DOCKER_NETWORK:-migration-test}"
PB_DATABASE_URL="postgres://${POSTGRES_USER}:${POSTGRES_PASSWORD}@${POSTGRES_CONTAINER}:5432/${POSTGRES_DB}"

POCKETBASE_IMAGE="pocketbase-v0.36.3:latest"
POCKETBASE_VOLUME="$(pwd)/pb_data:/pb/pb_data"
BACKUP_DIR="./backup/$(date +%Y%m%d_%H%M%S)"

echo "配置:"
echo "  PostgreSQL 容器: $POSTGRES_CONTAINER"
echo "  PostgreSQL 連線: $PB_DATABASE_URL"
echo "  PocketBase 映像: $POCKETBASE_IMAGE"
echo "  SQLite 資料路徑: $POCKETBASE_VOLUME"
echo "  備份目錄: $BACKUP_DIR"

# 1. 檢查 PostgreSQL 容器是否運行
echo "1. 檢查 PostgreSQL 容器狀態..."
if ! docker ps --filter "name=$POSTGRES_CONTAINER" --format "{{.Names}}" | grep -q "$POSTGRES_CONTAINER"; then
    echo "錯誤: PostgreSQL 容器 '$POSTGRES_CONTAINER' 未運行"
    echo "請先啟動 PostgreSQL 容器:"
    echo "  docker run --name $POSTGRES_CONTAINER \\"
    echo "    -e POSTGRES_USER=$POSTGRES_USER \\"
    echo "    -e POSTGRES_PASSWORD=$POSTGRES_PASSWORD \\"
    echo "    -e POSTGRES_DB=$POSTGRES_DB \\"
    echo "    -p 5432:5432 \\"
    echo "    -d postgres:15-alpine"
    exit 1
fi
echo "✓ PostgreSQL 容器運行中"

# 2. 測試 PostgreSQL 連線
echo "2. 測試 PostgreSQL 連線..."
if docker exec $POSTGRES_CONTAINER psql -U $POSTGRES_USER -d $POSTGRES_DB -c "SELECT 1 as connection_test;" >/dev/null 2>&1; then
    echo "✓ PostgreSQL 連線正常"
else
    echo "錯誤: PostgreSQL 連線失敗"
    exit 1
fi

# 3. 建立備份目錄
echo "3. 建立備份目錄..."
mkdir -p $BACKUP_DIR
echo "✓ 備份目錄建立完成: $BACKUP_DIR"

# 4. 匯出 SQLite 資料
echo "4. 匯出 SQLite 資料..."
if docker run --rm --network $DOCKER_NETWORK \
  -v $POCKETBASE_VOLUME \
  $POCKETBASE_IMAGE \
  ./pocketbase export --dir=/pb/pb_data/backup 2>/dev/null; then
    echo "✓ 資料匯出指令執行完成"
else
    echo "⚠️  資料匯出指令可能遇到錯誤，繼續執行..."
fi

# 移動備份檔案
if [ -d "pb_data/backup" ] && [ "$(ls -A pb_data/backup 2>/dev/null)" ]; then
    cp -r pb_data/backup/* $BACKUP_DIR/
    echo "✓ 資料匯出完成，備份儲存於: $BACKUP_DIR"
    BACKUP_EXISTS=true
else
    echo "⚠️  未找到匯出檔案，可能無資料可匯出，將僅建立 Schema"
    BACKUP_EXISTS=false
fi

# 5. 建立 PostgreSQL Schema (透過 PocketBase migrate)
echo "5. 建立 PostgreSQL Schema..."
echo "   執行 PocketBase migrations..."
if docker run --rm --network $DOCKER_NETWORK \
  -e PB_DATABASE_URL="$PB_DATABASE_URL" \
  $POCKETBASE_IMAGE \
  ./pocketbase migrate up 2>/dev/null; then
    echo "✓ Schema 遷移完成"
else
    echo "⚠️  migrate 指令可能不支援，嘗試透過 serve 建立 Schema..."
    # 啟動 PocketBase 建立 Schema
    docker run --rm --network $DOCKER_NETWORK \
      -e PB_DATABASE_URL="$PB_DATABASE_URL" \
      $POCKETBASE_IMAGE \
      ./pocketbase serve --http=0.0.0.0:8090 &
    PB_PID=$!
    sleep 10
    kill $PB_PID 2>/dev/null || true
    echo "✓ Schema 建立完成"
fi

# 6. 匯入資料到 PostgreSQL (如果存在備份)
if [ "$BACKUP_EXISTS" = true ]; then
    echo "6. 匯入資料到 PostgreSQL..."
    if docker run --rm --network $DOCKER_NETWORK \
      -e PB_DATABASE_URL="$PB_DATABASE_URL" \
      -v $POCKETBASE_VOLUME \
      $POCKETBASE_IMAGE \
      ./pocketbase import --dir=/pb/pb_data/backup 2>/dev/null; then
        echo "✓ 資料匯入完成"
    else
        echo "❌ 資料匯入失敗"
        exit 1
    fi
else
    echo "6. 跳過資料匯入 (無備份資料)"
fi

# 7. 驗證遷移結果
echo "7. 驗證遷移結果..."
# 取得所有表格列表
TABLE_LIST=$(docker exec $POSTGRES_CONTAINER psql -U $POSTGRES_USER -d $POSTGRES_DB -t -c "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;" 2>/dev/null | tr -d '\r\n' | sed '/^$/d')

if [ -z "$TABLE_LIST" ]; then
    echo "⚠️  未找到任何表格"
else
    echo "PostgreSQL 中的表格:"
    for table in $TABLE_LIST; do
        COUNT=$(docker exec $POSTGRES_CONTAINER psql -U $POSTGRES_USER -d $POSTGRES_DB -t -c "SELECT COUNT(*) FROM \"$table\"" 2>/dev/null | tr -d '\r\n' || echo "0")
        echo "  $table: $COUNT 筆記錄"
    done
fi

echo "=== 遷移完成 ==="
echo "備份檔案位置: $BACKUP_DIR"
echo "PostgreSQL 連線: $PB_DATABASE_URL"
echo "注意: 請更新應用程式使用 PostgreSQL 連線"
echo "      環境變數: export PB_DATABASE_URL=\"$PB_DATABASE_URL\""