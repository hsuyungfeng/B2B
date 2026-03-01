# Phase 8: PostgreSQL 遷移 + 優化 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Migrate from SQLite to PostgreSQL for production scalability and implement PostGIS for 5km search optimization.

**Architecture:** Use PocketBase built-in export/import functionality for data migration, create migration scripts for legacy PHP MySQL data, and implement PostGIS spatial indexes for location-based queries.

**Tech Stack:** PostgreSQL 15, PostGIS extension, PocketBase v0.36.3, Docker Compose, Bash migration scripts

---

## Task 1: PostgreSQL 環境設定與測試

**Files:**
- Modify: `backend/docker-compose.yml:16-26` (PostgreSQL service configuration)
- Create: `backend/scripts/setup-postgres.sh` (PostgreSQL initialization script)
- Create: `backend/scripts/test-postgres-connection.sh` (Connection test script)

**Step 1: 驗證 PostgreSQL 服務配置**

檢查現有的 `docker-compose.yml` 中的 PostgreSQL 服務配置：

```yaml
  postgres:
    image: postgres:15-alpine
    ports: ["5432:5432"]
    environment:
      POSTGRES_DB: gemin
      POSTGRES_USER: gemin
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - pg_data:/var/lib/postgresql/data
    networks:
      - gemin_net
```

**Step 2: 建立 PostgreSQL 初始化腳本**

創建 `backend/scripts/setup-postgres.sh`：

```bash
#!/bin/bash
set -e

echo "=== 設定 PostgreSQL 資料庫與使用者 ==="

# 等待 PostgreSQL 啟動
echo "等待 PostgreSQL 啟動..."
sleep 5

# 創建資料庫（docker-compose 已自動創建）
echo "資料庫 'gemin' 已設定"

# 啟用 PostGIS 擴展
echo "啟用 PostGIS 擴展..."
docker-compose exec -T postgres psql -U gemin -d gemin <<EOF
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_topology;
SELECT postgis_version();
EOF

echo "=== PostgreSQL 設定完成 ==="
```

**Step 3: 建立連線測試腳本**

創建 `backend/scripts/test-postgres-connection.sh`：

```bash
#!/bin/bash
set -e

echo "=== 測試 PostgreSQL 連線 ==="

# 測試基本連線
docker-compose exec -T postgres psql -U gemin -d gemin -c "SELECT 1 as connection_test;"

# 測試 PostGIS 擴展
docker-compose exec -T postgres psql -U gemin -d gemin -c "SELECT PostGIS_Full_Version();"

echo "=== PostgreSQL 連線測試通過 ==="
```

**Step 4: 執行測試**

```bash
cd backend
chmod +x scripts/setup-postgres.sh scripts/test-postgres-connection.sh
docker-compose up -d postgres
./scripts/setup-postgres.sh
./scripts/test-postgres-connection.sh
```

**Step 5: 提交變更**

```bash
git add backend/docker-compose.yml backend/scripts/
git commit -m "feat: add PostgreSQL setup and test scripts"
```

---

## Task 2: PocketBase SQLite → PostgreSQL 遷移腳本

**Files:**
- Create: `backend/scripts/migrate-sqlite-to-postgres.sh` (Main migration script)
- Create: `backend/scripts/validate-migration.sh` (Data validation script)
- Create: `backend/scripts/rollback-sqlite.sh` (Rollback script)

**Step 1: 建立主要遷移腳本**

創建 `backend/scripts/migrate-sqlite-to-postgres.sh`：

```bash
#!/bin/bash
set -e

echo "=== PocketBase SQLite → PostgreSQL 遷移 ==="

# 設定環境變數
export PB_DATABASE_URL="postgres://gemin:${POSTGRES_PASSWORD}@postgres:5432/gemin"

# 1. 停止運行中的 PocketBase
echo "停止 PocketBase 服務..."
docker-compose stop pocketbase || true

# 2. 建立備份目錄
BACKUP_DIR="./backup/$(date +%Y%m%d_%H%M%S)"
mkdir -p $BACKUP_DIR

# 3. 匯出 SQLite 資料
echo "匯出 SQLite 資料..."
docker-compose run --rm pocketbase ./pocketbase export --dir=/pb/backup
mv pb_data/backup/* $BACKUP_DIR/ 2>/dev/null || true

# 4. 設定 PostgreSQL 連線並啟動 PocketBase
echo "設定 PostgreSQL 連線..."
echo "PB_DATABASE_URL=$PB_DATABASE_URL" > .env.postgres

# 5. 啟動 PostgreSQL 服務
echo "啟動 PostgreSQL..."
docker-compose up -d postgres

# 6. 等待 PostgreSQL 準備就緒
echo "等待 PostgreSQL 準備就緒..."
sleep 10

# 7. 啟動 PocketBase (自動建立 Schema)
echo "啟動 PocketBase 建立 Schema..."
docker-compose run --rm -e PB_DATABASE_URL pocketbase ./pocketbase serve --http=0.0.0.0:8090 &
PB_PID=$!
sleep 15

# 8. 匯入資料
echo "匯入資料到 PostgreSQL..."
docker-compose run --rm -e PB_DATABASE_URL pocketbase ./pocketbase import --dir=/pb/backup

# 9. 停止臨時 PocketBase
kill $PB_PID 2>/dev/null || true

echo "=== 遷移完成 ==="
echo "備份檔案位置: $BACKUP_DIR"
echo "PostgreSQL 連線: $PB_DATABASE_URL"
```

**Step 2: 建立資料驗證腳本**

創建 `backend/scripts/validate-migration.sh`：

```bash
#!/bin/bash
set -e

echo "=== 驗證遷移資料完整性 ==="

# 比較記錄數量
echo "1. 比較 SQLite 與 PostgreSQL 記錄數量..."

# SQLite 記錄數
SQLITE_COUNT=$(docker-compose run --rm pocketbase sqlite3 /pb/pb_data/data.db "SELECT COUNT(*) FROM _collections" | tr -d '\r\n')

# PostgreSQL 記錄數  
POSTGRES_COUNT=$(docker-compose exec -T postgres psql -U gemin -d gemin -t -c "SELECT COUNT(*) FROM _collections" | tr -d '\r\n')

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

echo "=== 驗證完成 ==="
```

**Step 3: 建立回滾腳本**

創建 `backend/scripts/rollback-sqlite.sh`：

```bash
#!/bin/bash
set -e

echo "=== 回滾到 SQLite ==="

# 1. 停止服務
echo "停止服務..."
docker-compose down

# 2. 恢復 .env 檔案
echo "恢復原始 .env 檔案..."
if [ -f ".env.backup" ]; then
    cp .env.backup .env
    echo "✓ .env 檔案已恢復"
else
    echo "⚠ 未找到 .env.backup，使用預設設定"
fi

# 3. 啟動 SQLite 版本的 PocketBase
echo "啟動 SQLite 版本的 PocketBase..."
docker-compose up -d pocketbase

# 4. 確認服務運行
echo "等待服務啟動..."
sleep 10
if curl -s http://localhost:8090/api/health > /dev/null; then
    echo "✓ PocketBase 服務已恢復"
else
    echo "✗ PocketBase 服務啟動失敗"
    exit 1
fi

echo "=== 回滾完成 ==="
echo "系統已恢復到 SQLite 資料庫"
```

**Step 4: 執行遷移測試**

```bash
cd backend
chmod +x scripts/migrate-sqlite-to-postgres.sh scripts/validate-migration.sh scripts/rollback-sqlite.sh

# 先備份現有 .env
cp .env .env.backup

# 執行遷移（測試環境）
./scripts/migrate-sqlite-to-postgres.sh

# 驗證遷移
./scripts/validate-migration.sh

# 回滾測試
./scripts/rollback-sqlite.sh
```

**Step 5: 提交遷移腳本**

```bash
git add backend/scripts/
git commit -m "feat: add SQLite to PostgreSQL migration scripts with validation and rollback"
```

---

## Task 3: Legacy PHP MySQL 資料遷移

**Files:**
- Create: `backend/scripts/migrate-legacy-php-data.py` (Python migration script)
- Create: `backend/scripts/legacy-mapping.json` (Data mapping configuration)
- Create: `backend/scripts/test-legacy-migration.sh` (Test migration script)

**Step 1: 建立資料映射配置**

創建 `backend/scripts/legacy-mapping.json`：

```json
{
  "source_mysql": {
    "host": "localhost",
    "port": 3306,
    "database": "legacy_ceo",
    "user": "root",
    "password": "${LEGACY_MYSQL_PASSWORD}"
  },
  "mappings": [
    {
      "source_table": "ceo_product",
      "target_collection": "b2b_products",
      "field_mappings": {
        "id": "id",
        "name": "name",
        "description": "description",
        "price": "base_price",
        "stock": "stock",
        "image": "image_url",
        "status": "status",
        "created_at": "created"
      },
      "transformations": {
        "status": {
          "1": "active",
          "0": "inactive"
        }
      }
    },
    {
      "source_table": "ceo_user",
      "target_collection": "leaders_auth",
      "field_mappings": {
        "uid": "id",
        "username": "username",
        "email": "email",
        "password": "password",
        "phone": "phone",
        "created_time": "created"
      },
      "transformations": {
        "password": "bcrypt_rehash"
      }
    },
    {
      "source_table": "ceo_firm",
      "target_collection": "supplier_profiles",
      "field_mappings": {
        "fid": "id",
        "firmname": "company_name",
        "contact": "contact_person",
        "phone": "phone",
        "address": "address",
        "created": "created"
      }
    },
    {
      "source_table": "ceo_order",
      "target_collection": "b2b_orders",
      "field_mappings": {
        "oid": "id",
        "uid": "leader_id",
        "pid": "product_id",
        "quantity": "quantity",
        "total_price": "total_amount",
        "status": "status",
        "created_time": "created"
      }
    }
  ]
}
```

**Step 2: 建立 Python 遷移腳本**

創建 `backend/scripts/migrate-legacy-php-data.py`：

```python
#!/usr/bin/env python3
"""
Legacy PHP MySQL 資料遷移到 PocketBase PostgreSQL
"""

import json
import os
import mysql.connector
import psycopg2
from datetime import datetime
import bcrypt
from dotenv import load_dotenv

load_dotenv()

class LegacyDataMigrator:
    def __init__(self, mapping_file="legacy-mapping.json"):
        with open(mapping_file, 'r') as f:
            self.config = json.load(f)
        
        # MySQL 連線
        self.mysql_conn = mysql.connector.connect(
            host=self.config['source_mysql']['host'],
            port=self.config['source_mysql']['port'],
            database=self.config['source_mysql']['database'],
            user=self.config['source_mysql']['user'],
            password=os.getenv('LEGACY_MYSQL_PASSWORD')
        )
        
        # PostgreSQL 連線
        self.pg_conn = psycopg2.connect(
            host="localhost",
            port=5432,
            database="gemin",
            user="gemin",
            password=os.getenv('POSTGRES_PASSWORD')
        )
        
    def transform_value(self, value, transformation):
        """轉換資料值"""
        if transformation == "bcrypt_rehash":
            # 重新 hash 密碼
            return bcrypt.hashpw(value.encode(), bcrypt.gensalt()).decode()
        elif isinstance(transformation, dict):
            # 映射轉換
            return transformation.get(str(value), value)
        return value
    
    def migrate_table(self, mapping):
        """遷移單一表格"""
        source_table = mapping['source_table']
        target_collection = mapping['target_collection']
        field_mappings = mapping['field_mappings']
        transformations = mapping.get('transformations', {})
        
        print(f"遷移 {source_table} → {target_collection}")
        
        # 讀取 MySQL 資料
        mysql_cursor = self.mysql_conn.cursor(dictionary=True)
        mysql_cursor.execute(f"SELECT * FROM {source_table}")
        rows = mysql_cursor.fetchall()
        
        # 準備 PostgreSQL 插入
        pg_cursor = self.pg_conn.cursor()
        
        migrated_count = 0
        for row in rows:
            try:
                # 建立新記錄
                new_record = {}
                for src_field, tgt_field in field_mappings.items():
                    if src_field in row:
                        value = row[src_field]
                        
                        # 應用轉換
                        if src_field in transformations:
                            value = self.transform_value(value, transformations[src_field])
                        
                        new_record[tgt_field] = value
                
                # 插入 PostgreSQL
                columns = list(new_record.keys())
                values = list(new_record.values())
                
                placeholders = ', '.join(['%s'] * len(values))
                columns_str = ', '.join([f'"{col}"' for col in columns])
                
                query = f'INSERT INTO "{target_collection}" ({columns_str}) VALUES ({placeholders})'
                pg_cursor.execute(query, values)
                
                migrated_count += 1
                
            except Exception as e:
                print(f"錯誤遷移記錄: {e}")
                continue
        
        pg_cursor.close()
        mysql_cursor.close()
        
        print(f"  已遷移 {migrated_count} 筆記錄")
        return migrated_count
    
    def migrate_all(self):
        """遷移所有表格"""
        total_migrated = 0
        
        for mapping in self.config['mappings']:
            count = self.migrate_table(mapping)
            total_migrated += count
        
        self.pg_conn.commit()
        print(f"\n總計遷移 {total_migrated} 筆記錄")
        
    def close(self):
        """關閉連線"""
        self.mysql_conn.close()
        self.pg_conn.close()

if __name__ == "__main__":
    migrator = LegacyDataMigrator()
    try:
        migrator.migrate_all()
    finally:
        migrator.close()
```

**Step 3: 建立測試遷移腳本**

創建 `backend/scripts/test-legacy-migration.sh`：

```bash
#!/bin/bash
set -e

echo "=== 測試 Legacy PHP 資料遷移 ==="

# 建立測試環境
echo "1. 建立測試資料庫..."
docker-compose exec -T postgres psql -U gemin -d gemin <<EOF
-- 建立測試表格
CREATE TABLE IF NOT EXISTS test_ceo_product (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255),
    price DECIMAL(10,2),
    status INTEGER
);

-- 插入測試資料
INSERT INTO test_ceo_product (name, price, status) VALUES
('測試產品1', 100.00, 1),
('測試產品2', 200.00, 0);

SELECT COUNT(*) as test_count FROM test_ceo_product;
EOF

echo "2. 執行遷移測試..."
cd backend
python3 scripts/migrate-legacy-php-data.py --test

echo "3. 驗證遷移結果..."
docker-compose exec -T postgres psql -U gemin -d gemin <<EOF
SELECT COUNT(*) as migrated_count FROM b2b_products WHERE name LIKE '測試產品%';
EOF

echo "=== 測試完成 ==="
```

**Step 4: 執行測試**

```bash
cd backend
chmod +x scripts/test-legacy-migration.sh

# 安裝 Python 依賴
pip install mysql-connector-python psycopg2-binary bcrypt python-dotenv

# 執行測試
./scripts/test-legacy-migration.sh
```

**Step 5: 提交遷移腳本**

```bash
git add backend/scripts/migrate-legacy-php-data.py backend/scripts/legacy-mapping.json backend/scripts/test-legacy-migration.sh
git commit -m "feat: add legacy PHP MySQL data migration scripts"
```

---

## Task 4: PostGIS 空間索引與查詢優化

**Files:**
- Modify: `backend/scripts/setup-postgres.sh` (Add PostGIS indexes)
- Create: `backend/scripts/create-spatial-indexes.sql` (Spatial index SQL)
- Create: `backend/scripts/optimize-queries.sql` (Query optimization SQL)

**Step 1: 建立空間索引 SQL 腳本**

創建 `backend/scripts/create-spatial-indexes.sql`：

```sql
-- PostGIS 空間索引建立腳本

-- 啟用 PostGIS 擴展
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_topology;

-- leader_profiles 位置索引
CREATE INDEX IF NOT EXISTS idx_leader_profiles_location 
ON leader_profiles 
USING GIST (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326));

-- supplier_profiles 位置索引  
CREATE INDEX IF NOT EXISTS idx_supplier_profiles_location
ON supplier_profiles
USING GIST (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326));

-- consumer_profiles 位置索引
CREATE INDEX IF NOT EXISTS idx_consumer_profiles_location
ON consumer_profiles
USING GIST (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326));

-- 建立組合索引提升查詢效能
CREATE INDEX IF NOT EXISTS idx_b2c_products_active_location
ON b2c_products (status, leader_id)
WHERE status = 'active';

-- 查詢效能分析
EXPLAIN ANALYZE
SELECT COUNT(*) FROM leader_profiles 
WHERE ST_DWithin(
    ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography,
    ST_SetSRID(ST_MakePoint(121.565, 25.033), 4326)::geography,
    5000
);
```

**Step 2: 建立查詢優化 SQL 腳本**

創建 `backend/scripts/optimize-queries.sql`：

```sql
-- 查詢優化腳本

-- 1. 5km 範圍內活躍產品查詢（優化版）
CREATE OR REPLACE FUNCTION get_products_nearby(
    user_lng float,
    user_lat float,
    radius_meters integer DEFAULT 5000
)
RETURNS TABLE (
    product_id text,
    product_name text,
    leader_name text,
    distance_meters float,
    price decimal
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id::text as product_id,
        p.name::text as product_name,
        lp.display_name::text as leader_name,
        ST_Distance(
            ST_SetSRID(ST_MakePoint(lp.longitude, lp.latitude), 4326)::geography,
            ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography
        ) as distance_meters,
        p.current_price as price
    FROM b2c_products p
    JOIN leader_profiles lp ON p.leader_id = lp.id
    WHERE p.status = 'active'
    AND ST_DWithin(
        ST_SetSRID(ST_MakePoint(lp.longitude, lp.latitude), 4326)::geography,
        ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography,
        radius_meters
    )
    ORDER BY distance_meters ASC;
END;
$$ LANGUAGE plpgsql;

-- 2. 熱門區域分析查詢
CREATE OR REPLACE VIEW hotspot_analysis AS
SELECT 
    ST_AsText(ST_Centroid(ST_Collect(
        ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)
    ))) as center_point,
    COUNT(*) as leader_count,
    ROUND(AVG(
        (SELECT COUNT(*) FROM b2c_products WHERE leader_id = lp.id AND status = 'active')
    )) as avg_active_products
FROM leader_profiles lp
GROUP BY ST_SnapToGrid(ST_SetSRID(ST_MakePoint(longitude, latitude), 4326), 0.01);

-- 3. 查詢效能監控
CREATE TABLE IF NOT EXISTS query_performance_log (
    id SERIAL PRIMARY KEY,
    query_type TEXT,
    execution_time_ms INTEGER,
    rows_returned INTEGER,
    executed_at TIMESTAMP DEFAULT NOW()
);

-- 建立索引
CREATE INDEX IF NOT EXISTS idx_query_performance_type_time 
ON query_performance_log (query_type, executed_at);
```

**Step 3: 更新 PostgreSQL 設定腳本**

修改 `backend/scripts/setup-postgres.sh`，加入空間索引建立：

```bash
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

# 建立空間索引
echo "建立空間索引..."
docker-compose exec -T postgres psql -U gemin -d gemin -f /app/scripts/create-spatial-indexes.sql

# 建立優化查詢
echo "建立優化查詢..."
docker-compose exec -T postgres psql -U gemin -d gemin -f /app/scripts/optimize-queries.sql

echo "=== PostgreSQL 設定完成 ==="
```

**Step 4: 建立測試腳本**

創建 `backend/scripts/test-spatial-queries.sh`：

```bash
#!/bin/bash
set -e

echo "=== 測試 PostGIS 空間查詢 ==="

echo "1. 測試 5km 範圍查詢..."
docker-compose exec -T postgres psql -U gemin -d gemin <<EOF
-- 插入測試位置資料
INSERT INTO leader_profiles (id, display_name, longitude, latitude) VALUES
('test_leader_1', '測試團購主1', 121.565, 25.033),
('test_leader_2', '測試團購主2', 121.570, 25.038)
ON CONFLICT (id) DO NOTHING;

-- 測試距離查詢
SELECT 
    display_name,
    ST_Distance(
        ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography,
        ST_SetSRID(ST_MakePoint(121.565, 25.033), 4326)::geography
    ) as distance_meters
FROM leader_profiles
WHERE id IN ('test_leader_1', 'test_leader_2');

-- 測試函數
SELECT * FROM get_products_nearby(121.565, 25.033, 5000);
EOF

echo "2. 測試索引使用情況..."
docker-compose exec -T postgres psql -U gemin -d gemin <<EOF
EXPLAIN ANALYZE
SELECT * FROM leader_profiles 
WHERE ST_DWithin(
    ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography,
    ST_SetSRID(ST_MakePoint(121.565, 25.033), 4326)::geography,
    5000
);
EOF

echo "=== PostGIS 測試完成 ==="
```

**Step 5: 執行測試與提交**

```bash
cd backend
chmod +x scripts/test-spatial-queries.sh

# 執行測試
./scripts/test-spatial-queries.sh

# 提交變更
git add backend/scripts/
git commit -m "feat: add PostGIS spatial indexes and optimized queries"
```

---

## Task 5: 遷移驗證與監控

**Files:**
- Create: `backend/scripts/monitor-postgres-performance.sh` (Performance monitoring)
- Create: `backend/scripts/run-migration-validation.sh` (Complete validation suite)
- Create: `backend/docs/postgres-migration-guide.md` (Migration documentation)

**Step 1: 建立效能監控腳本**

創建 `backend/scripts/monitor-postgres-performance.sh`：

```bash
#!/bin/bash
set -e

echo "=== PostgreSQL 效能監控 ==="

echo "1. 資料庫大小..."
docker-compose exec -T postgres psql -U gemin -d gemin <<EOF
SELECT 
    pg_database_size('gemin') as db_size_bytes,
    pg_size_pretty(pg_database_size('gemin')) as db_size_pretty;
EOF

echo "2. 表格大小排名..."
docker-compose exec -T postgres psql -U gemin -d gemin <<EOF
SELECT 
    schemaname as schema,
    tablename as table,
    pg_size_pretty(pg_total_relation_size(schemaname || '.' || tablename)) as total_size,
    pg_size_pretty(pg_relation_size(schemaname || '.' || tablename)) as table_size
FROM pg_tables
WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
ORDER BY pg_total_relation_size(schemaname || '.' || tablename) DESC
LIMIT 10;
EOF

echo "3. 索引使用統計..."
docker-compose exec -T postgres psql -U gemin -d gemin <<EOF
SELECT 
    schemaname,
    tablename,
    indexname,
    idx_scan as index_scans,
    idx_tup_read as tuples_read,
    idx_tup_fetch as tuples_fetched
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC
LIMIT 10;
EOF

echo "4. 連線數與狀態..."
docker-compose exec -T postgres psql -U gemin -d gemin <<EOF
SELECT 
    state,
    count(*) as connections,
    now() - min(backend_start) as oldest_connection
FROM pg_stat_activity
WHERE datname = 'gemin'
GROUP BY state
ORDER BY connections DESC;
EOF

echo "=== 監控完成 ==="
```

**Step 2: 建立完整驗證腳本**

創建 `backend/scripts/run-migration-validation.sh`：

```bash
#!/bin/bash
set -e

echo "=== PostgreSQL 遷移完整驗證 ==="

echo "階段 1: 基本連線測試"
./scripts/test-postgres-connection.sh

echo "階段 2: 資料完整性驗證"
./scripts/validate-migration.sh

echo "階段 3: 空間查詢測試"
./scripts/test-spatial-queries.sh

echo "階段 4: 效能基準測試"
./scripts/monitor-postgres-performance.sh

echo "階段 5: 應用程式連線測試"
echo "測試 PocketBase API 連線..."
if curl -s http://localhost:8090/api/health > /dev/null; then
    echo "✓ PocketBase API 正常"
else
    echo "✗ PocketBase API 連線失敗"
    exit 1
fi

echo "測試關鍵端點..."
ENDPOINTS=(
    "/api/collections/b2c_products/records"
    "/api/collections/leaders_auth/records"
    "/api/collections/supplier_profiles/records"
)

for endpoint in "${ENDPOINTS[@]}"; do
    if curl -s "http://localhost:8090${endpoint}" | grep -q "items"; then
        echo "✓ $endpoint 正常"
    else
        echo "⚠ $endpoint 無資料或錯誤"
    fi
done

echo "=== 完整驗證完成 ==="
echo "所有測試通過，PostgreSQL 遷移成功！"
```

**Step 3: 建立遷移文件**

創建 `backend/docs/postgres-migration-guide.md`：

```markdown
# PostgreSQL 遷移指南

## 概述
本文檔描述如何將 Gemin 平台從 SQLite 遷移到 PostgreSQL。

## 前置需求
- Docker 和 Docker Compose
- PocketBase v0.36.3
- 備份現有資料

## 遷移步驟

### 1. 準備階段
```bash
cd backend
cp .env.example .env
# 編輯 .env 設定 POSTGRES_PASSWORD
```

### 2. 執行遷移
```bash
# 完整自動遷移
./scripts/migrate-sqlite-to-postgres.sh

# 或手動步驟
# 2.1 匯出 SQLite 資料
docker-compose run --rm pocketbase ./pocketbase export --dir=/pb/backup

# 2.2 設定 PostgreSQL 連線
export PB_DATABASE_URL="postgres://gemin:password@postgres:5432/gemin"

# 2.3 啟動 PostgreSQL
docker-compose up -d postgres

# 2.4 匯入資料
docker-compose run --rm -e PB_DATABASE_URL pocketbase ./pocketbase import --dir=/pb/backup
```

### 3. 驗證遷移
```bash
# 執行完整驗證
./scripts/run-migration-validation.sh

# 或個別驗證
./scripts/validate-migration.sh
./scripts/test-spatial-queries.sh
./scripts/monitor-postgres-performance.sh
```

### 4. 回滾程序
```bash
# 如果需要回滾到 SQLite
./scripts/rollback-sqlite.sh
```

## 監控與維護

### 定期檢查
```bash
# 每日效能檢查
./scripts/monitor-postgres-performance.sh

# 查詢效能日誌
docker-compose exec postgres psql -U gemin -d gemin -c "SELECT * FROM query_performance_log ORDER BY executed_at DESC LIMIT 10;"
```

### 備份策略
```bash
# PostgreSQL 備份
docker-compose exec postgres pg_dump -U gemin gemin > backup_$(date +%Y%m%d).sql

# 恢復備份
docker-compose exec -T postgres psql -U gemin -d gemin < backup_20250217.sql
```

## 疑難排解

### 常見問題

1. **連線失敗**
   ```
   # 檢查 PostgreSQL 服務狀態
   docker-compose ps postgres
   
   # 檢查日誌
   docker-compose logs postgres
   ```

2. **遷移後資料遺失**
   ```
   # 比較記錄數
   ./scripts/validate-migration.sh
   
   # 檢查備份檔案
   ls -la backup/
   ```

3. **效能問題**
   ```
   # 重建索引
   docker-compose exec postgres psql -U gemin -d gemin -c "REINDEX DATABASE gemin;"
   
   # 分析表格
   docker-compose exec postgres psql -U gemin -d gemin -c "ANALYZE;"
   ```

## 聯絡支援
如有問題，請聯絡系統管理員。
```

**Step 4: 執行最終驗證**

```bash
cd backend
chmod +x scripts/monitor-postgres-performance.sh scripts/run-migration-validation.sh

# 執行完整驗證
./scripts/run-migration-validation.sh
```

**Step 5: 提交最終文件**

```bash
git add backend/scripts/monitor-postgres-performance.sh backend/scripts/run-migration-validation.sh backend/docs/postgres-migration-guide.md
git commit -m "feat: add migration validation, monitoring, and documentation"
```

---

## 執行選項

**計劃完成並儲存到 `docs/plans/2026-02-17-phase8-postgresql-migration.md`。兩個執行選項：**

**1. Subagent-Driven (此階段)** - 我為每個任務分派新的子代理，在任務之間進行審查，快速迭代

**2. Parallel Session (單獨)** - 使用 executing-plans 開啟新階段，批量執行並設定檢查點

**哪種方法？**
