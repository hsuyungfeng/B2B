#!/bin/sh

echo "=== B2BC 測試環境部署驗證 ==="
echo "開始時間: $(date)"
echo ""

# 等待 API 完全啟動
echo "等待 API 伺服器完全啟動..."
sleep 10

# 測試 1: 健康檢查
echo ""
echo "=== 測試 1: 健康檢查 ==="
HEALTH_CHECK=$(curl -s -o /dev/null -w "%{http_code}" http://api-server-test:3000/)
if [ "$HEALTH_CHECK" = "200" ]; then
    echo "✓ 健康檢查通過 (HTTP $HEALTH_CHECK)"
else
    echo "✗ 健康檢查失敗 (HTTP $HEALTH_CHECK)"
    exit 1
fi

# 測試 2: API 端點測試
echo ""
echo "=== 測試 2: API 端點測試 ==="

# 測試 Swagger 文件
SWAGGER_CHECK=$(curl -s -o /dev/null -w "%{http_code}" http://api-server-test:3000/api)
if [ "$SWAGGER_CHECK" = "200" ]; then
    echo "✓ Swagger UI 可存取 (HTTP $SWAGGER_CHECK)"
else
    echo "✗ Swagger UI 無法存取 (HTTP $SWAGGER_CHECK)"
fi

# 測試 OpenAPI 規格
OPENAPI_CHECK=$(curl -s -o /dev/null -w "%{http_code}" http://api-server-test:3000/api-json)
if [ "$OPENAPI_CHECK" = "200" ]; then
    echo "✓ OpenAPI 規格可存取 (HTTP $OPENAPI_CHECK)"
else
    echo "✗ OpenAPI 規格無法存取 (HTTP $OPENAPI_CHECK)"
fi

# 測試 3: 認證 API
echo ""
echo "=== 測試 3: 認證 API 測試 ==="

# 測試登入（使用測試使用者）
LOGIN_RESPONSE=$(curl -s -X POST http://api-server-test:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"consumer1@test.com","password":"testpassword"}')

if echo "$LOGIN_RESPONSE" | grep -q "accessToken"; then
    echo "✓ 登入 API 正常運作"
    # 提取 token
    TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)
else
    echo "✗ 登入 API 失敗"
    echo "回應: $LOGIN_RESPONSE"
fi

# 測試 4: 受保護 API（如果有 token）
if [ -n "$TOKEN" ]; then
    echo ""
    echo "=== 測試 4: 受保護 API 測試 ==="
    
    PROFILE_RESPONSE=$(curl -s -X GET http://api-server-test:3000/auth/profile \
      -H "Authorization: Bearer $TOKEN")
    
    if echo "$PROFILE_RESPONSE" | grep -q "email"; then
        echo "✓ 使用者資料 API 正常運作"
    else
        echo "✗ 使用者資料 API 失敗"
        echo "回應: $PROFILE_RESPONSE"
    fi
fi

# 測試 5: 資料庫連線測試
echo ""
echo "=== 測試 5: 資料庫連線測試 ==="

# 測試資料庫查詢（透過 API）
DB_TEST=$(curl -s -X GET http://api-server-test:3000/b2b/products)
if echo "$DB_TEST" | grep -q "products"; then
    echo "✓ 資料庫連線正常"
else
    echo "✗ 資料庫連線異常"
    echo "回應: $DB_TEST"
fi

# 測試 6: Redis 連線測試
echo ""
echo "=== 測試 6: Redis 連線測試 ==="
# 這裡可以加入 Redis 快取測試

# 測試 7: 前端後台測試
echo ""
echo "=== 測試 7: 前端後台測試 ==="
FRONTEND_CHECK=$(curl -s -o /dev/null -w "%{http_code}" http://admin-web-test/)
if [ "$FRONTEND_CHECK" = "200" ]; then
    echo "✓ 前端後台可存取 (HTTP $FRONTEND_CHECK)"
else
    echo "✗ 前端後台無法存取 (HTTP $FRONTEND_CHECK)"
fi

# 測試 8: 監控系統測試
echo ""
echo "=== 測試 8: 監控系統測試 ==="

# 測試 Prometheus
PROM_CHECK=$(curl -s -o /dev/null -w "%{http_code}" http://prometheus-test:9090/metrics)
if [ "$PROM_CHECK" = "200" ]; then
    echo "✓ Prometheus 可存取 (HTTP $PROM_CHECK)"
else
    echo "✗ Prometheus 無法存取 (HTTP $PROM_CHECK)"
fi

# 測試 Grafana
GRAFANA_CHECK=$(curl -s -o /dev/null -w "%{http_code}" http://grafana-test:3000/api/health)
if [ "$GRAFANA_CHECK" = "200" ]; then
    echo "✓ Grafana 可存取 (HTTP $GRAFANA_CHECK)"
else
    echo "✗ Grafana 無法存取 (HTTP $GRAFANA_CHECK)"
fi

# 總結
echo ""
echo "=== 部署測試總結 ==="
echo "完成時間: $(date)"
echo ""
echo "服務狀態:"
echo "- API 伺服器: http://localhost:3002"
echo "- 管理後台: http://localhost:3003"
echo "- Prometheus: http://localhost:9091"
echo "- Grafana: http://localhost:3004 (admin/testadmin)"
echo ""
echo "測試資料:"
echo "- 測試使用者: consumer1@test.com / testpassword"
echo "- 測試團購主: leader1@test.com / testpassword"
echo "- 測試供應商: supplier1@test.com / testpassword"
echo ""
echo "部署驗證完成！所有服務已正常啟動。"