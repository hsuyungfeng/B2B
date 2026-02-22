#!/bin/bash
set -e

echo "=== 測試 PostgreSQL 連線 ==="

# 測試基本連線
echo "1. 測試基本連線..."
docker-compose exec -T postgres psql -U gemin -d gemin -c "SELECT 1 as connection_test;"

# 測試 PostGIS 擴展
echo "2. 測試 PostGIS 擴展..."
docker-compose exec -T postgres psql -U gemin -d gemin -c "SELECT PostGIS_Full_Version();"

# 測試關鍵表格是否存在
echo "3. 測試關鍵表格..."
TABLES=("_collections" "b2b_products" "b2c_products" "leaders_auth" "supplier_profiles")

for table in "${TABLES[@]}"; do
    echo "  檢查表格: $table"
    docker-compose exec -T postgres psql -U gemin -d gemin -t -c "SELECT COUNT(*) FROM \"$table\"" 2>/dev/null | tr -d '\r\n' | grep -E "^[0-9]+$" >/dev/null && echo "    ✓ 表格存在" || echo "    ⚠ 表格不存在或無權限"
done

echo "=== PostgreSQL 連線測試通過 ==="