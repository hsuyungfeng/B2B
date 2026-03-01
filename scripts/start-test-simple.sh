#!/bin/bash

echo "啟動 B2BC 測試環境 (簡化版)..."
echo ""

# 建立必要的目錄
mkdir -p test-logs/api-server

# 停止並移除現有容器
echo "清理現有容器..."
docker stop b2bc-postgres-test b2bc-redis-test b2bc-api-test 2>/dev/null
docker rm b2bc-postgres-test b2bc-redis-test b2bc-api-test 2>/dev/null

# 啟動 PostgreSQL (使用 PostGIS 版本)
echo "啟動 PostgreSQL..."
docker run -d \
  --name b2bc-postgres-test \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=testpassword \
  -e POSTGRES_DB=b2bc_test \
  -p 5433:5432 \
  postgis/postgis:15-3.4-alpine

# 啟動 Redis
echo "啟動 Redis..."
docker run -d \
  --name b2bc-redis-test \
  -p 6380:6379 \
  redis:7-alpine

# 等待資料庫啟動
echo "等待資料庫啟動..."
sleep 10

# 檢查資料庫是否正常
echo "檢查資料庫連線..."
docker exec b2bc-postgres-test pg_isready -U postgres -d b2bc_test

# 啟動 API 伺服器 (使用現有映像或直接執行)
echo "啟動 API 伺服器..."
cd api-server

# 使用 nodemon 在開發模式執行 (會自動同步資料庫)
NODE_ENV=test \
DATABASE_URL=postgresql://postgres:testpassword@localhost:5433/b2bc_test \
REDIS_URL=redis://localhost:6380 \
JWT_SECRET=test-jwt-secret-key-for-testing-only \
JWT_EXPIRES_IN=1h \
LOG_LEVEL=debug \
npm run start:dev &

API_PID=$!
cd ..

echo "API 伺服器啟動中 (PID: $API_PID)..."
echo "等待 API 伺服器準備完成..."

# 等待 API 伺服器啟動
sleep 30

# 檢查 API 是否正常
echo "檢查 API 健康狀態..."
curl -f http://localhost:3000/health || echo "API 尚未完全就緒，繼續等待..."
sleep 10

# 插入測試資料
echo "插入測試資料..."
docker exec -i b2bc-postgres-test psql -U postgres -d b2bc_test < test-data/init-test-db-after-tables.sql

echo ""
echo "測試環境啟動完成！"
echo ""
echo "服務訪問地址："
echo "- API 伺服器: http://localhost:3000"
echo "- PostgreSQL: localhost:5433 (postgres/testpassword)"
echo "- Redis: localhost:6380"
echo ""
echo "執行測試指令："
echo "curl http://localhost:3000/health"
echo "curl http://localhost:3000/api/auth/login"
echo ""

# 保持腳本執行
echo "按 Ctrl+C 停止測試環境"
wait $API_PID