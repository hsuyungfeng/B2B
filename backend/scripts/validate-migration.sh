#!/bin/bash
set -e

echo "=== 驗證遷移資料完整性 ==="

# 比較記錄數量
echo "1. 比較 SQLite 與 PostgreSQL 記錄數量..."

# SQLite 記錄數
echo "讀取 SQLite 記錄數..."
SQLITE_COUNT=$(docker-compose run --rm pocketbase sqlite3 /pb/pb_data/data.db "SELECT COUNT(*) FROM _collections" 2>/dev/null | tr -d '\r\n' || echo "0")

# PostgreSQL 記錄數  
echo "讀取 PostgreSQL 記錄數..."
POSTGRES_COUNT=$(docker-compose exec -T postgres psql -U gemin -d gemin -t -c "SELECT COUNT(*) FROM _collections" 2>/dev/null | tr -d '\r\n' || echo "0")

echo "SQLite 集合數量: $SQLITE_COUNT"
echo "PostgreSQL 集合數量: $POSTGRES_COUNT"

if [ "$SQLITE_COUNT" = "$POSTGRES_COUNT" ]; then
    echo "✓ 集合數量匹配"
else
    echo "✗ 集合數量不匹配"
    exit 1
fi

# 測試關鍵集合
echo "2. 測試關鍵集合資料..."

COLLECTIONS=("b2b_products" "b2c_products" "leaders_auth" "supplier_profiles" "consumer_profiles")

for collection in "${COLLECTIONS[@]}"; do
    echo "  檢查 $collection..."
    
    # PostgreSQL 記錄數
    PG_COUNT=$(docker-compose exec -T postgres psql -U gemin -d gemin -t -c "SELECT COUNT(*) FROM \"$collection\"" 2>/dev/null | tr -d '\r\n' || echo "0")
    
    echo "    PostgreSQL 記錄數: $PG_COUNT"
    
    if [ "$PG_COUNT" -gt 0 ]; then
        echo "    ✓ $collection 有資料"
    else
        echo "    ⚠ $collection 無資料 (可能是空集合)"
    fi
done

# 測試資料一致性
echo "3. 測試資料一致性..."
echo "  檢查 _collections 名稱..."
docker-compose exec -T postgres psql -U gemin -d gemin -t -c "SELECT name FROM _collections ORDER BY name;" > pg_collections.txt
docker-compose run --rm pocketbase sqlite3 /pb/pb_data/data.db "SELECT name FROM _collections ORDER BY name;" > sqlite_collections.txt 2>/dev/null || true

if diff -q pg_collections.txt sqlite_collections.txt >/dev/null; then
    echo "  ✓ 集合名稱一致"
else
    echo "  ⚠ 集合名稱不一致"
    echo "  PostgreSQL 集合:"
    cat pg_collections.txt
    echo "  SQLite 集合:"
    cat sqlite_collections.txt
fi

# 清理暫存檔案
rm -f pg_collections.txt sqlite_collections.txt

echo "=== 驗證完成 ==="