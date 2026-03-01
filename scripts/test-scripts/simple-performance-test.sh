#!/bin/bash

echo "=== B2BC 性能測試 ==="
echo "開始時間: $(date)"
echo ""

# 測試 1: API 回應時間測試
echo "測試 1: API 回應時間測試"
echo "------------------------"

# 測試根端點回應時間
echo "測試 API 根端點 (10 次請求)..."
TOTAL_TIME=0
for i in {1..10}; do
    START_TIME=$(date +%s%N)
    curl -s -o /dev/null http://localhost:3000/api
    END_TIME=$(date +%s%N)
    REQUEST_TIME=$(( (END_TIME - START_TIME) / 1000000 ))
    TOTAL_TIME=$((TOTAL_TIME + REQUEST_TIME))
    echo "  請求 $i: ${REQUEST_TIME}ms"
done
AVG_TIME=$((TOTAL_TIME / 10))
echo "平均回應時間: ${AVG_TIME}ms"

if [ $AVG_TIME -lt 100 ]; then
    echo "✓ 性能優秀 (< 100ms)"
elif [ $AVG_TIME -lt 500 ]; then
    echo "✓ 性能良好 (< 500ms)"
elif [ $AVG_TIME -lt 1000 ]; then
    echo "⚠ 性能普通 (< 1000ms)"
else
    echo "✗ 性能較差 (> 1000ms)"
fi

echo ""

# 測試 2: 並發請求測試
echo "測試 2: 並發請求測試"
echo "------------------------"

# 同時發送 5 個請求
echo "同時發送 5 個並發請求..."
START_TIME=$(date +%s%N)
for i in {1..5}; do
    curl -s -o /dev/null http://localhost:3000/api &
done
wait
END_TIME=$(date +%s%N)
CONCURRENT_TIME=$(( (END_TIME - START_TIME) / 1000000 ))
echo "5 個並發請求完成時間: ${CONCURRENT_TIME}ms"

if [ $CONCURRENT_TIME -lt 1000 ]; then
    echo "✓ 並發處理能力良好"
else
    echo "⚠ 並發處理能力需優化"
fi

echo ""

# 測試 3: 資料庫查詢性能
echo "測試 3: 資料庫查詢性能"
echo "------------------------"

# 檢查資料庫查詢時間
echo "測試資料庫簡單查詢..."
DB_START_TIME=$(date +%s%N)
docker exec b2bc-postgres-test psql -U postgres -d b2bc_test -c "SELECT 1;" > /dev/null 2>&1
DB_END_TIME=$(date +%s%N)
DB_QUERY_TIME=$(( (DB_END_TIME - DB_START_TIME) / 1000000 ))
echo "資料庫查詢時間: ${DB_QUERY_TIME}ms"

if [ $DB_QUERY_TIME -lt 50 ]; then
    echo "✓ 資料庫性能優秀"
elif [ $DB_QUERY_TIME -lt 200 ]; then
    echo "✓ 資料庫性能良好"
else
    echo "⚠ 資料庫性能需注意"
fi

echo ""

# 測試 4: 記憶體使用檢查
echo "測試 4: 記憶體使用檢查"
echo "------------------------"

# 檢查容器記憶體使用
echo "檢查容器記憶體使用情況..."
docker stats --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}" b2bc-postgres-test b2bc-redis-test 2>/dev/null || echo "無法取得容器狀態資訊"

echo ""

# 測試 5: 壓力測試模擬
echo "測試 5: 壓力測試模擬"
echo "------------------------"

echo "模擬 30 秒持續請求..."
STRESS_START=$(date +%s)
REQUEST_COUNT=0
while [ $(($(date +%s) - STRESS_START)) -lt 30 ]; do
    curl -s -o /dev/null http://localhost:3000/api &
    REQUEST_COUNT=$((REQUEST_COUNT + 1))
    sleep 0.1
done
wait
echo "30 秒內發送請求數: ${REQUEST_COUNT}"
RPS=$((REQUEST_COUNT / 30))
echo "平均請求率: ${RPS} requests/second"

if [ $RPS -gt 50 ]; then
    echo "✓ 高負載處理能力優秀"
elif [ $RPS -gt 20 ]; then
    echo "✓ 高負載處理能力良好"
elif [ $RPS -gt 10 ]; then
    echo "⚠ 高負載處理能力普通"
else
    echo "✗ 高負載處理能力需改善"
fi

echo ""
echo "=== 性能測試總結 ==="
echo "完成時間: $(date)"
echo ""
echo "性能指標:"
echo "- API 平均回應時間: ${AVG_TIME}ms"
echo "- 並發請求處理時間: ${CONCURRENT_TIME}ms"
echo "- 資料庫查詢時間: ${DB_QUERY_TIME}ms"
echo "- 壓力測試 RPS: ${RPS} requests/second"
echo ""
echo "建議:"
echo "1. 監控 API 回應時間，確保 < 500ms"
echo "2. 優化資料庫查詢，目標 < 100ms"
echo "3. 考慮增加快取層提升性能"
echo "4. 設定性能監控告警"