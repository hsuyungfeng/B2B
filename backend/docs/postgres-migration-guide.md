# PostgreSQL 遷移指南

## 概述
本文檔描述如何將 Gemin 平台從 SQLite 遷移到 PostgreSQL。

## 前置需求
- Docker 和 Docker CLI (docker-compose 可選)
- PocketBase v0.36.3
- 備份現有資料
- PostgreSQL 15+ 與 PostGIS 擴展

## 遷移步驟

### 1. 準備階段
```bash
cd backend
cp .env.example .env
# 編輯 .env 設定 POSTGRES_PASSWORD
```

### 2. 啟動 PostgreSQL (使用 Docker)
如果 docker-compose 無法使用，可手動啟動 PostgreSQL：

```bash
# 手動啟動 PostgreSQL 容器
docker run -d --name postgres \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_USER=gemin \
  -e POSTGRES_DB=gemin \
  -p 5432:5432 \
  -v pg_data:/var/lib/postgresql/data \
  postgres:15-alpine

# 等待啟動完成
sleep 10

# 啟用 PostGIS 擴展
docker exec postgres psql -U gemin -d gemin -c "CREATE EXTENSION IF NOT EXISTS postgis;"
```

### 3. 執行遷移 (推薦使用 pgloader)

#### 方案 A: 使用 pgloader (推薦方法)
pgloader 是 SQLite → PostgreSQL 遷移的最佳實踐工具，經過完整測試驗證：

```bash
# 完整自動遷移 (推薦)
cd backend
chmod +x scripts/migrate-sqlite-to-postgres.sh
./scripts/migrate-sqlite-to-postgres.sh

# 或手動使用 pgloader
docker run --rm \
  --name pgloader-migration \
  --network gemin_net \
  -v "$(pwd)/pb_data/data.db:/tmp/data.db:ro" \
  dimitri/pgloader:latest \
  pgloader /dev/stdin << 'EOF'
LOAD DATABASE
    FROM sqlite:///tmp/data.db
    INTO postgresql://gemin:password@postgres:5432/gemin
WITH include no drop, create tables, create indexes, reset sequences,
     foreign keys,
     batch rows = 1000
SET maintenance_work_mem to '128MB',
    work_mem to '12MB',
    search_path to 'public'
CAST type text to text drop not null,
     type varchar to varchar drop not null,
     type boolean to boolean using tinyint-to-boolean,
     type json to json using json-to-jsonb;
EOF
```

#### 方案 B: 備用遷移方法 (僅當 pgloader 不可用時)
**注意：** PocketBase v0.36.3 不支援 export/import 命令，執行以下命令會啟動伺服器而非匯出資料。

```bash
# 設定 PostgreSQL 連線
export PB_DATABASE_URL="postgres://gemin:password@postgres:5432/gemin"

# 啟動 PocketBase 連接 PostgreSQL (自動建立 Schema)
docker-compose up -d pocketbase

# 等待服務啟動
sleep 15

# 創建管理員帳戶
docker-compose exec pocketbase /pocketbase superuser upsert admin@example.com adminpassword123
```

#### 遷移完成後
```bash
# 啟動正式服務
docker-compose up -d pocketbase
```

### 4. 驗證遷移
```bash
# 執行完整驗證
./scripts/run-migration-validation.sh

# 或個別驗證
./scripts/validate-migration.sh
./scripts/monitor-postgres-performance.sh
```

### 5. 回滾程序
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
docker exec postgres psql -U gemin -d gemin -c "SELECT * FROM query_performance_log ORDER BY executed_at DESC LIMIT 10;"
```

### 備份策略
```bash
# PostgreSQL 備份
docker exec postgres pg_dump -U gemin gemin > backup_$(date +%Y%m%d).sql

# 恢復備份
docker exec -i postgres psql -U gemin -d gemin < backup_20250217.sql
```

## Docker Compose 問題解決

### 當前問題
執行 `docker-compose up` 時出現錯誤：
```
URLSchemeUnknown: Not supported URL scheme http+docker
```

### 可能原因
1. Docker Compose v1.29.2 與 Python docker-py 庫相容性問題
2. 環境變數或配置文件設定錯誤
3. Python 套件衝突

### 解決方案

#### 方案 1: 使用 Docker Compose Plugin (推薦)
```bash
# 安裝 Docker Compose Plugin
sudo apt update
sudo apt install docker-compose-plugin

# 使用新命令 (注意: compose 是 docker 的子命令)
docker compose version
docker compose up -d postgres
```

#### 方案 2: 修復現有 docker-compose
```bash
# 重新安裝 docker-compose
sudo apt remove docker-compose
sudo apt install docker-compose

# 或使用 pip (可能需要虛擬環境)
python3 -m venv venv
source venv/bin/activate
pip install docker-compose
```

#### 方案 3: 直接使用 Docker 命令
所有腳本已支援直接使用 `docker` 命令，設定環境變數：
```bash
export POSTGRES_CONTAINER=postgres
export POSTGRES_USER=gemin
export POSTGRES_DB=gemin
```

## PostGIS 擴展策略

### 映像選擇
有兩種方式啟用 PostGIS 擴展：

1. **使用 postgis/postgis 映像 (推薦)**
   ```bash
   docker run -d --name postgres \
     -e POSTGRES_PASSWORD=password \
     -e POSTGRES_USER=gemin \
     -e POSTGRES_DB=gemin \
     -p 5432:5432 \
     -v pg_data:/var/lib/postgresql/data \
     postgis/postgis:15-3.4-alpine
   ```
   - 優點：已包含完整 PostGIS 擴展，無需額外安裝
   - 缺點：映像體積較大

2. **使用 postgres:15-alpine 並手動安裝 PostGIS**
   ```bash
   docker run -d --name postgres \
     -e POSTGRES_PASSWORD=password \
     -e POSTGRES_USER=gemin \
     -e POSTGRES_DB=gemin \
     -p 5432:5432 \
     -v pg_data:/var/lib/postgresql/data \
     postgres:15-alpine
   
   # 進入容器安裝 PostGIS
   docker exec postgres apk add --no-cache postgis
   docker exec postgres psql -U gemin -d gemin -c "CREATE EXTENSION IF NOT EXISTS postgis;"
   ```
   - 優點：基礎映像較小，可控制安裝項目
   - 缺點：需要額外安裝步驟，可能增加部署複雜度

### 推薦方案
**生產環境推薦使用 postgis/postgis 映像**，確保 PostGIS 擴展完整且版本相容性一致。開發環境可根據需要選擇任一方案。

## 空間查詢優化

### PostGIS 索引
遷移後執行空間索引建立：
```bash
# 執行空間索引腳本
docker exec postgres psql -U gemin -d gemin -f /app/scripts/create-spatial-indexes.sql
```

### 優化查詢函數
```bash
# 建立優化查詢函數
docker exec postgres psql -U gemin -d gemin -f /app/scripts/optimize-queries.sql
```

## Legacy PHP 資料遷移

### 準備工作
1. 安裝 Python 依賴：
```bash
pip install mysql-connector-python psycopg2-binary bcrypt python-dotenv
```

2. 建立映射配置文件：
```bash
cp backend/scripts/legacy-mapping.json.example backend/scripts/legacy-mapping.json
# 編輯 legacy-mapping.json 設定實際資料庫連線
```

3. 執行遷移：
```bash
cd backend
python3 scripts/migrate-legacy-php-data.py --run
```

## 疑難排解

### 常見問題

1. **連線失敗**
   ```
   # 檢查 PostgreSQL 服務狀態
   docker ps | grep postgres
   
   # 檢查日誌
   docker logs postgres
   
   # 測試連線
   docker exec postgres psql -U gemin -d gemin -c "SELECT 1;"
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
   docker exec postgres psql -U gemin -d gemin -c "REINDEX DATABASE gemin;"
   
   # 分析表格
   docker exec postgres psql -U gemin -d gemin -c "ANALYZE;"
   ```

4. **Docker Compose 問題**
   ```
   # 暫時使用 Docker 命令替代
   export POSTGRES_CONTAINER=postgres
   ./scripts/setup-postgres.sh  # 修改腳本使用 docker 而非 docker-compose
   ```

## 聯絡支援
如有問題，請聯絡系統管理員或參考以下資源：
- [PostgreSQL 官方文件](https://www.postgresql.org/docs/)
- [PostGIS 文件](https://postgis.net/documentation/)
- [PocketBase 遷移指南](https://pocketbase.io/docs/going-to-production/)

---

## 附錄: 腳本列表

| 腳本名稱 | 用途 | 依賴 |
|---------|------|------|
| `setup-postgres.sh` | PostgreSQL 初始化與 PostGIS 設定 | Docker |
| `test-postgres-connection.sh` | PostgreSQL 連線測試 | Docker |
| `migrate-sqlite-to-postgres.sh` | SQLite → PostgreSQL 遷移 (使用 pgloader) | Docker, pgloader |
| `migrate-sqlite-to-postgres-pgloader.sh` | pgloader 專用遷移腳本 | Docker, pgloader |
| `test-pocketbase-pg-compatibility.sh` | PocketBase 與 PostgreSQL 相容性測試 | Docker, curl |
| `validate-migration.sh` | 遷移資料完整性驗證 | Docker, SQLite3 |
| `monitor-postgres-performance.sh` | PostgreSQL 效能監控 | Docker |
| `run-migration-validation.sh` | 完整遷移驗證套件 | Docker, SQLite3, curl |
| `migrate-legacy-php-data.py` | Legacy PHP 資料遷移 | Python, MySQL, PostgreSQL |
| `test-full-migration-flow.sh` | 完整遷移流程端到端測試 | Docker, SQLite3, curl |

## 版本記錄
- v1.1 (2026-02-19): 更新遷移方法，推薦使用 pgloader 工具，新增相容性測試與完整流程測試
- v1.0 (2026-02-17): 初始版本，包含基本遷移步驟與問題解決方案