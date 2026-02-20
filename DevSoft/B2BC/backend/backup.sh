#!/bin/bash
set -e

echo "=== Gemin 平台資料備份腳本 ==="
echo "備份時間: $(date)"
echo ""

# 設定變數
BACKUP_DIR="./backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_NAME="gemin_backup_${TIMESTAMP}"

# 創建備份目錄
mkdir -p "${BACKUP_DIR}"

echo "步驟 1: 備份 PostgreSQL 資料庫"
if docker-compose -f docker-compose.production.yml ps postgres | grep -q "Up"; then
    docker-compose -f docker-compose.production.yml exec postgres pg_dumpall -U gemin > "${BACKUP_DIR}/${BACKUP_NAME}_postgres.sql"
    gzip -f "${BACKUP_DIR}/${BACKUP_NAME}_postgres.sql"
    echo "✅ PostgreSQL 備份完成: ${BACKUP_DIR}/${BACKUP_NAME}_postgres.sql.gz"
else
    echo "⚠️  PostgreSQL 容器未運行，跳過資料庫備份"
fi
echo ""

echo "步驟 2: 備份 PocketBase 資料"
if docker-compose -f docker-compose.production.yml ps pocketbase | grep -q "Up"; then
    # 備份 PocketBase 資料目錄
    docker cp $(docker-compose -f docker-compose.production.yml ps -q pocketbase):/pb/pb_data "${BACKUP_DIR}/${BACKUP_NAME}_pbdata"
    tar -czf "${BACKUP_DIR}/${BACKUP_NAME}_pbdata.tar.gz" -C "${BACKUP_DIR}" "${BACKUP_NAME}_pbdata"
    rm -rf "${BACKUP_DIR}/${BACKUP_NAME}_pbdata"
    echo "✅ PocketBase 資料備份完成: ${BACKUP_DIR}/${BACKUP_NAME}_pbdata.tar.gz"
else
    echo "⚠️  PocketBase 容器未運行，跳過資料備份"
fi
echo ""

echo "步驟 3: 備份 nginx 日誌"
if [ -d "nginx_logs" ]; then
    tar -czf "${BACKUP_DIR}/${BACKUP_NAME}_nginx_logs.tar.gz" nginx_logs/
    echo "✅ nginx 日誌備份完成: ${BACKUP_DIR}/${BACKUP_NAME}_nginx_logs.tar.gz"
else
    echo "⚠️  nginx_logs 目錄不存在，跳過日誌備份"
fi
echo ""

echo "步驟 4: 備份 SSL 憑證"
if [ -d "ssl" ]; then
    tar -czf "${BACKUP_DIR}/${BACKUP_NAME}_ssl.tar.gz" ssl/
    echo "✅ SSL 憑證備份完成: ${BACKUP_DIR}/${BACKUP_NAME}_ssl.tar.gz"
fi

if [ -d "letsencrypt" ]; then
    tar -czf "${BACKUP_DIR}/${BACKUP_NAME}_letsencrypt.tar.gz" letsencrypt/
    echo "✅ Let's Encrypt 憑證備份完成: ${BACKUP_DIR}/${BACKUP_NAME}_letsencrypt.tar.gz"
fi
echo ""

echo "步驟 5: 備份環境設定"
if [ -f ".env.production" ]; then
    cp .env.production "${BACKUP_DIR}/${BACKUP_NAME}_env.txt"
    echo "✅ 環境設定備份完成: ${BACKUP_DIR}/${BACKUP_NAME}_env.txt"
fi

if [ -f "docker-compose.production.yml" ]; then
    cp docker-compose.production.yml "${BACKUP_DIR}/${BACKUP_NAME}_docker-compose.yml"
    echo "✅ Docker 配置備份完成: ${BACKUP_DIR}/${BACKUP_NAME}_docker-compose.yml"
fi
echo ""

echo "步驟 6: 清理舊備份 (保留最近 30 天)"
find "${BACKUP_DIR}" -name "gemin_backup_*.gz" -mtime +30 -delete
find "${BACKUP_DIR}" -name "gemin_backup_*.tar.gz" -mtime +30 -delete
find "${BACKUP_DIR}" -name "gemin_backup_*.txt" -mtime +30 -delete
find "${BACKUP_DIR}" -name "gemin_backup_*.yml" -mtime +30 -delete
echo "✅ 舊備份清理完成 (保留最近 30 天)"
echo ""

echo "備份完成摘要:"
echo "備份目錄: ${BACKUP_DIR}"
ls -la "${BACKUP_DIR}/${BACKUP_NAME}"* 2>/dev/null || echo "未創建備份檔案"
echo ""
echo "總備份大小:"
du -sh "${BACKUP_DIR}/${BACKUP_NAME}"* 2>/dev/null || echo "無備份檔案"
echo ""
echo "=== 備份完成 ==="
echo "建議設定定期備份:"
echo "  crontab -e 加入:"
echo "  0 2 * * * $(pwd)/backup.sh >> $(pwd)/backup.log 2>&1"
echo ""