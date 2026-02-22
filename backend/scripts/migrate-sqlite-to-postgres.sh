#!/bin/bash
set -e

echo "=== PocketBase SQLite → PostgreSQL 遷移 (使用 pgloader) ==="

# 設定環境變數
POSTGRES_PASSWORD="${POSTGRES_PASSWORD:-password}"
export PB_DATABASE_URL="postgres://gemin:${POSTGRES_PASSWORD}@postgres:5432/gemin"

# 1. 停止運行中的 PocketBase
echo "停止 PocketBase 服務..."
docker-compose stop pocketbase || true

# 2. 建立備份目錄
BACKUP_DIR="./backup/$(date +%Y%m%d_%H%M%S)"
mkdir -p $BACKUP_DIR
echo "備份目錄: $BACKUP_DIR"

# 3. 備份 SQLite 資料庫
echo "備份 SQLite 資料庫..."
SQLITE_DB="./pb_data/data.db"
if [ -f "$SQLITE_DB" ]; then
    cp "$SQLITE_DB" "$BACKUP_DIR/data.db"
    echo "✅ SQLite 資料庫備份完成: $BACKUP_DIR/data.db"
else
    echo "⚠️ SQLite 資料庫不存在: $SQLITE_DB"
    echo "請確保 PocketBase 已初始化並有資料"
    exit 1
fi

# 4. 設定 PostgreSQL 連線
echo "設定 PostgreSQL 連線..."
echo "PB_DATABASE_URL=$PB_DATABASE_URL" > .env.postgres

# 5. 啟動 PostgreSQL 服務
echo "啟動 PostgreSQL..."
docker-compose up -d postgres

# 6. 等待 PostgreSQL 準備就緒
echo "等待 PostgreSQL 準備就緒..."
sleep 10

# 7. 使用 pgloader 遷移資料
echo "使用 pgloader 遷移 SQLite → PostgreSQL..."

# 建立 pgloader 配置檔案
PGLOADER_CONFIG="$BACKUP_DIR/pgloader-config.load"
cat > "$PGLOADER_CONFIG" << EOF
LOAD DATABASE
    FROM sqlite:///tmp/data.db
    INTO postgresql://gemin:${POSTGRES_PASSWORD}@postgres:5432/gemin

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
  --network "gemin_net" \
  -v "$(pwd)/$SQLITE_DB:/tmp/data.db:ro" \
  -v "$(pwd)/$BACKUP_DIR:/tmp/backup:rw" \
  dimitri/pgloader:latest \
  pgloader /tmp/backup/pgloader-config.load

echo "✅ 遷移完成！"

# 8. 驗證遷移結果
echo "驗證遷移結果..."
docker-compose exec postgres psql -U gemin -d gemin -c "
SELECT 
    schemaname,
    tablename,
    tableowner
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
"

# 9. 啟動 PocketBase 並創建 superuser
echo "啟動 PocketBase 服務..."
docker-compose up -d pocketbase

echo "等待 PocketBase 啟動..."
sleep 15

# 10. 創建 superuser (如果需要)
echo "創建 superuser..."
if docker-compose exec pocketbase /pocketbase superuser upsert admin@example.com adminpassword123 2>/dev/null; then
    echo "✅ Superuser 創建成功"
else
    echo "⚠️ 無法創建 superuser，可能已存在"
fi

echo "=== 遷移完成 ==="
echo "備份檔案位置: $BACKUP_DIR"
echo "PostgreSQL 連線: $PB_DATABASE_URL"
echo "PocketBase 管理員: admin@example.com / adminpassword123"