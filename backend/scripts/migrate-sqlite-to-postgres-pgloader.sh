#!/bin/bash
set -e

echo "=== 使用 pgloader 遷移 SQLite → PostgreSQL ==="

# 設定變數
SQLITE_PATH="${1:-./pb_data/data.db}"
POSTGRES_HOST="${2:-postgres-test}"
POSTGRES_PORT="${3:-5432}"
POSTGRES_DB="${4:-gemin}"
POSTGRES_USER="${5:-gemin}"
POSTGRES_PASSWORD="${6:-password}"
NETWORK="${7:-migration-test}"
BACKUP_DIR="./backup/$(date +%Y%m%d_%H%M%S)"

echo "SQLite 檔案: $SQLITE_PATH"
echo "PostgreSQL 目標: postgres://${POSTGRES_USER}:****@${POSTGRES_HOST}:${POSTGRES_PORT}/${POSTGRES_DB}"
echo "網路: $NETWORK"

# 檢查 SQLite 檔案是否存在
if [ ! -f "$SQLITE_PATH" ]; then
    echo "錯誤: SQLite 檔案不存在: $SQLITE_PATH"
    exit 1
fi

# 檢查 PostgreSQL 容器是否運行
if ! docker ps | grep -q "$POSTGRES_HOST"; then
    echo "錯誤: PostgreSQL 容器 '$POSTGRES_HOST' 未運行"
    echo "請先啟動 PostgreSQL 容器"
    exit 1
fi

# 建立備份目錄
mkdir -p "$BACKUP_DIR"
echo "備份目錄: $BACKUP_DIR"

# 備份 SQLite 檔案
echo "備份 SQLite 檔案..."
cp "$SQLITE_PATH" "$BACKUP_DIR/data.db"
echo "備份完成: $BACKUP_DIR/data.db"

# 建立 pgloader 配置檔案
PGLOADER_CONFIG="$BACKUP_DIR/pgloader-config.load"
cat > "$PGLOADER_CONFIG" << EOF
LOAD DATABASE
    FROM sqlite:///tmp/data.db
    INTO postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@${POSTGRES_HOST}:${POSTGRES_PORT}/${POSTGRES_DB}

WITH include no drop, create tables, create indexes, reset sequences,
     foreign keys,
     batch rows = 1000,
     batch concurrency = 1,
     multiple readers per thread,
     rows per range = 50000,
     prefetch rows = 50000

SET maintenance_work_mem to '128MB',
    work_mem to '12MB',
    search_path to 'public'

CAST type text to text drop not null,
     type varchar to varchar drop not null,
     type boolean to boolean using tinyint-to-boolean,
     type json to json using json-to-jsonb;
EOF

echo "pgloader 配置檔案建立: $PGLOADER_CONFIG"

# 執行 pgloader 遷移
echo "開始遷移 SQLite → PostgreSQL..."
docker run --rm \
  --name pgloader-migration \
  --network "$NETWORK" \
  -v "$(pwd)/$SQLITE_PATH:/tmp/data.db:ro" \
  -v "$(pwd)/$BACKUP_DIR:/tmp/backup:rw" \
  dimitri/pgloader:latest \
  pgloader /tmp/backup/pgloader-config.load

echo "遷移完成！"

# 驗證遷移結果
echo "驗證遷移結果..."
docker exec "$POSTGRES_HOST" psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "
SELECT 
    schemaname,
    tablename,
    tableowner,
    tablespace,
    hasindexes,
    hasrules,
    hastriggers,
    rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
"

echo "=== pgloader 遷移完成 ==="
echo "備份位置: $BACKUP_DIR"
echo "PostgreSQL 表格清單已顯示如上"