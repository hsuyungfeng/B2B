#!/bin/bash
set -e

echo "=== PostgreSQL 遷移完整驗證 ==="

# 配置
POSTGRES_CONTAINER=${POSTGRES_CONTAINER:-"postgres"}
POSTGRES_USER=${POSTGRES_USER:-"gemin"}
POSTGRES_DB=${POSTGRES_DB:-"gemin"}
SQLITE_DB=${SQLITE_DB:-"./pb_data/data.db"}

echo "配置:"
echo "  PostgreSQL 容器: $POSTGRES_CONTAINER"
echo "  PostgreSQL 資料庫: $POSTGRES_DB"
echo "  PostgreSQL 使用者: $POSTGRES_USER"
echo "  SQLite 資料庫: $SQLITE_DB"

# 檢查必要命令
for cmd in docker sqlite3; do
    if ! command -v $cmd >/dev/null 2>&1; then
        echo "錯誤: 缺少必要命令 '$cmd'"
        exit 1
    fi
done

echo "階段 1: 檢查 PostgreSQL 容器狀態"
if ! docker ps --filter "name=$POSTGRES_CONTAINER" --format "{{.Names}}" | grep -q "$POSTGRES_CONTAINER"; then
    echo "⚠ PostgreSQL 容器未運行，跳過 PostgreSQL 相關測試"
    PG_CONTAINER_RUNNING=false
else
    PG_CONTAINER_RUNNING=true
    echo "✓ PostgreSQL 容器運行中"
fi

echo "階段 2: 檢查 SQLite 資料庫"
if [ -f "$SQLITE_DB" ]; then
    echo "✓ SQLite 資料庫存在: $SQLITE_DB"
    SQLITE_EXISTS=true
else
    echo "⚠ SQLite 資料庫不存在: $SQLITE_DB"
    SQLITE_EXISTS=false
fi

if [ "$PG_CONTAINER_RUNNING" = true ]; then
    echo "階段 3: PostgreSQL 基本連線測試"
    if docker exec $POSTGRES_CONTAINER psql -U $POSTGRES_USER -d $POSTGRES_DB -c "SELECT 1 as connection_test;" >/dev/null 2>&1; then
        echo "✓ PostgreSQL 連線正常"
    else
        echo "✗ PostgreSQL 連線失敗"
        exit 1
    fi
    
    echo "階段 4: 檢查 PostGIS 擴展"
    if docker exec $POSTGRES_CONTAINER psql -U $POSTGRES_USER -d $POSTGRES_DB -c "SELECT PostGIS_Full_Version();" >/dev/null 2>&1; then
        echo "✓ PostGIS 擴展已啟用"
    else
        echo "⚠ PostGIS 擴展未啟用或查詢失敗"
    fi
    
    echo "階段 5: 檢查關鍵表格"
    TABLES=("_collections" "b2b_products" "b2c_products" "leaders_auth" "supplier_profiles")
    
    for table in "${TABLES[@]}"; do
        COUNT=$(docker exec $POSTGRES_CONTAINER psql -U $POSTGRES_USER -d $POSTGRES_DB -t -c "SELECT COUNT(*) FROM \"$table\"" 2>/dev/null | tr -d '\r\n' || echo "0")
        if [ "$COUNT" = "0" ]; then
            echo "  ⚠ $table: 0 筆記錄 (可能為空表格)"
        else
            echo "  ✓ $table: $COUNT 筆記錄"
        fi
    done
fi

if [ "$SQLITE_EXISTS" = true ] && [ "$PG_CONTAINER_RUNNING" = true ]; then
    echo "階段 6: 資料一致性比較"
    
    # 比較集合數量
    SQLITE_COUNT=$(sqlite3 "$SQLITE_DB" "SELECT COUNT(*) FROM _collections" 2>/dev/null || echo "0")
    PG_COUNT=$(docker exec $POSTGRES_CONTAINER psql -U $POSTGRES_USER -d $POSTGRES_DB -t -c "SELECT COUNT(*) FROM _collections" 2>/dev/null | tr -d '\r\n' || echo "0")
    
    echo "  SQLite 集合數: $SQLITE_COUNT"
    echo "  PostgreSQL 集合數: $PG_COUNT"
    
    if [ "$SQLITE_COUNT" = "$PG_COUNT" ]; then
        echo "  ✓ 集合數量匹配"
    else
        echo "  ⚠ 集合數量不匹配"
    fi
fi

echo "階段 7: 應用程式連線測試"
echo "測試 PocketBase API 連線..."
if curl -s http://localhost:8090/api/health >/dev/null 2>&1; then
    echo "✓ PocketBase API 正常"
    
    # 測試關鍵端點
    ENDPOINTS=(
        "/api/collections/b2c_products/records"
        "/api/collections/leaders_auth/records"
        "/api/collections/supplier_profiles/records"
    )
    
    for endpoint in "${ENDPOINTS[@]}"; do
        if curl -s "http://localhost:8090${endpoint}" | grep -q "items"; then
            echo "  ✓ $endpoint 正常"
        else
            echo "  ⚠ $endpoint 無資料或錯誤"
        fi
    done
else
    echo "⚠ PocketBase API 連線失敗 (可能未運行)"
fi

echo "=== 驗證完成 ==="
if [ "$PG_CONTAINER_RUNNING" = true ]; then
    echo "PostgreSQL 環境正常，可進行遷移測試"
else
    echo "注意: PostgreSQL 容器未運行，部分測試跳過"
    echo "請先啟動 PostgreSQL 容器:"
    echo "  docker run -d --name postgres \\"
    echo "    -e POSTGRES_PASSWORD=password \\"
    echo "    -e POSTGRES_USER=gemin \\"
    echo "    -e POSTGRES_DB=gemin \\"
    echo "    -p 5432:5432 \\"
    echo "    postgres:15-alpine"
fi