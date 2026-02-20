#!/bin/bash
set -e

echo "=== PostgreSQL 效能監控 ==="

# 容器名稱配置
POSTGRES_CONTAINER=${POSTGRES_CONTAINER:-"postgres"}
POSTGRES_USER=${POSTGRES_USER:-"gemin"}
POSTGRES_DB=${POSTGRES_DB:-"gemin"}

echo "使用容器: $POSTGRES_CONTAINER"
echo "資料庫: $POSTGRES_DB, 使用者: $POSTGRES_USER"

# 檢查容器是否運行
if ! docker ps --filter "name=$POSTGRES_CONTAINER" --format "{{.Names}}" | grep -q "$POSTGRES_CONTAINER"; then
    echo "錯誤: PostgreSQL 容器 '$POSTGRES_CONTAINER' 未運行"
    echo "請先啟動 PostgreSQL 容器:"
    echo "  docker run -d --name postgres -e POSTGRES_PASSWORD=password -e POSTGRES_USER=gemin -e POSTGRES_DB=gemin -p 5432:5432 postgres:15-alpine"
    exit 1
fi

echo "1. 資料庫大小..."
docker exec $POSTGRES_CONTAINER psql -U $POSTGRES_USER -d $POSTGRES_DB <<EOF
SELECT 
    pg_database_size('$POSTGRES_DB') as db_size_bytes,
    pg_size_pretty(pg_database_size('$POSTGRES_DB')) as db_size_pretty;
EOF

echo "2. 表格大小排名..."
docker exec $POSTGRES_CONTAINER psql -U $POSTGRES_USER -d $POSTGRES_DB <<EOF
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
docker exec $POSTGRES_CONTAINER psql -U $POSTGRES_USER -d $POSTGRES_DB <<EOF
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
docker exec $POSTGRES_CONTAINER psql -U $POSTGRES_USER -d $POSTGRES_DB <<EOF
SELECT 
    state,
    count(*) as connections,
    now() - min(backend_start) as oldest_connection
FROM pg_stat_activity
WHERE datname = '$POSTGRES_DB'
GROUP BY state
ORDER BY connections DESC;
EOF

echo "5. 查詢效能分析..."
docker exec $POSTGRES_CONTAINER psql -U $POSTGRES_USER -d $POSTGRES_DB <<EOF
SELECT 
    query,
    calls,
    total_exec_time,
    mean_exec_time,
    rows
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 5;
EOF

echo "=== 監控完成 ==="
echo "提示: 可設定環境變數調整監控目標:"
echo "  export POSTGRES_CONTAINER=your_container_name"
echo "  export POSTGRES_USER=your_username"
echo "  export POSTGRES_DB=your_database"