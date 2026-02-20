#!/bin/bash
set -e

echo "=== 設定 PostgreSQL 資料庫與使用者 ==="

# 等待 PostgreSQL 啟動
echo "等待 PostgreSQL 啟動..."
sleep 5

# 啟用 PostGIS 擴展
echo "啟用 PostGIS 擴展..."
docker-compose exec -T postgres psql -U gemin -d gemin <<EOF
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_topology;
SELECT postgis_version();
EOF

# 建立空間索引（如果腳本存在）
if [ -f "scripts/create-spatial-indexes.sql" ]; then
    echo "建立空間索引..."
    docker-compose exec -T postgres psql -U gemin -d gemin -f /app/scripts/create-spatial-indexes.sql
else
    echo "⚠ 空間索引腳本不存在，跳過索引建立"
fi

# 建立優化查詢（如果腳本存在）
if [ -f "scripts/optimize-queries.sql" ]; then
    echo "建立優化查詢..."
    docker-compose exec -T postgres psql -U gemin -d gemin -f /app/scripts/optimize-queries.sql
else
    echo "⚠ 優化查詢腳本不存在，跳過查詢建立"
fi

echo "=== PostgreSQL 設定完成 ==="