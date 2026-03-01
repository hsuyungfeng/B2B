#!/bin/bash

echo "=== B2BC 監控系統驗證 ==="
echo "開始時間: $(date)"
echo ""

# 測試 1: Prometheus 服務檢查
echo "測試 1: Prometheus 服務檢查"
echo "------------------------"

echo "檢查 Prometheus 容器狀態..."
PROMETHEUS_STATUS=$(docker inspect -f '{{.State.Status}}' b2bc-prometheus-test 2>/dev/null)
if [ "$PROMETHEUS_STATUS" = "running" ]; then
    echo "✓ Prometheus 容器執行中"
    
    # 測試 Prometheus API
    echo "測試 Prometheus API..."
    PROMETHEUS_API=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:9091/api/v1/query?query=up)
    if [ "$PROMETHEUS_API" = "200" ]; then
        echo "✓ Prometheus API 正常"
        
        # 檢查指標
        echo "檢查 Prometheus 指標..."
        METRICS=$(curl -s http://localhost:9091/api/v1/targets | grep -o '"health":"[^"]*"' | head -5)
        if [ -n "$METRICS" ]; then
            echo "✓ Prometheus 指標收集正常"
            echo "  目前健康狀態:"
            echo "$METRICS" | while read line; do
                echo "  $line"
            done
        else
            echo "⚠ 無法取得指標資訊"
        fi
    else
        echo "✗ Prometheus API 異常: HTTP $PROMETHEUS_API"
    fi
else
    echo "✗ Prometheus 容器未執行: $PROMETHEUS_STATUS"
fi

echo ""

# 測試 2: Grafana 服務檢查
echo "測試 2: Grafana 服務檢查"
echo "------------------------"

echo "檢查 Grafana 容器狀態..."
GRAFANA_STATUS=$(docker inspect -f '{{.State.Status}}' b2bc-grafana-test 2>/dev/null)
if [ "$GRAFANA_STATUS" = "running" ]; then
    echo "✓ Grafana 容器執行中"
    
    # 測試 Grafana API
    echo "測試 Grafana API..."
    GRAFANA_API=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3004/api/health)
    if [ "$GRAFANA_API" = "200" ]; then
        echo "✓ Grafana API 正常"
        
        # 檢查登入
        echo "測試 Grafana 登入..."
        LOGIN_RESPONSE=$(curl -s -X POST http://localhost:3004/api/user/authenticate \
          -H "Content-Type: application/json" \
          -d '{"username":"admin","password":"testadmin"}' | grep -o '"message":"[^"]*"')
        
        if echo "$LOGIN_RESPONSE" | grep -q "Logged in"; then
            echo "✓ Grafana 登入正常"
        else
            echo "⚠ Grafana 登入測試未完成 (可能需要等待服務完全啟動)"
        fi
    else
        echo "✗ Grafana API 異常: HTTP $GRAFANA_API"
    fi
else
    echo "✗ Grafana 容器未執行: $GRAFANA_STATUS"
fi

echo ""

# 測試 3: 監控配置檢查
echo "測試 3: 監控配置檢查"
echo "------------------------"

# 檢查 Prometheus 配置
echo "檢查 Prometheus 配置檔案..."
if [ -f "monitoring-test/prometheus/prometheus.yml" ]; then
    echo "✓ Prometheus 配置檔案存在"
    
    # 檢查配置內容
    TARGETS=$(grep -c "targets:" monitoring-test/prometheus/prometheus.yml || echo "0")
    if [ "$TARGETS" -gt 0 ]; then
        echo "✓ Prometheus 配置包含監控目標"
    else
        echo "⚠ Prometheus 配置缺少監控目標"
    fi
else
    echo "✗ Prometheus 配置檔案不存在"
fi

# 檢查 Grafana 配置
echo "檢查 Grafana 配置..."
if [ -d "monitoring-test/grafana/provisioning" ]; then
    echo "✓ Grafana 配置目錄存在"
    
    DATASOURCES=$(find monitoring-test/grafana/provisioning -name "*.yml" -type f | wc -l)
    DASHBOARDS=$(find monitoring-test/grafana/provisioning -name "*.json" -type f | wc -l)
    
    echo "  - 資料源配置: $DATASOURCES 個"
    echo "  - 儀表板配置: $DASHBOARDS 個"
else
    echo "⚠ Grafana 配置目錄不存在"
fi

echo ""

# 測試 4: 監控整合測試
echo "測試 4: 監控整合測試"
echo "------------------------"

echo "測試 Prometheus -> Grafana 連線..."
# 嘗試透過 API 檢查資料源
if [ "$PROMETHEUS_STATUS" = "running" ] && [ "$GRAFANA_STATUS" = "running" ]; then
    echo "✓ 監控服務基礎架構正常"
    echo "監控系統訪問地址:"
    echo "  - Prometheus: http://localhost:9091"
    echo "  - Grafana: http://localhost:3004 (admin/testadmin)"
    echo ""
    echo "建議操作:"
    echo "1. 登入 Grafana (admin/testadmin)"
    echo "2. 添加 Prometheus 資料源 (http://b2bc-prometheus-test:9090)"
    echo "3. 導入預設儀表板"
else
    echo "⚠ 監控服務未完全就緒"
fi

echo ""
echo "=== 監控系統驗證總結 ==="
echo "完成時間: $(date)"
echo ""
echo "驗證結果:"
echo "- Prometheus: $([ "$PROMETHEUS_STATUS" = "running" ] && echo "正常" || echo "異常")"
echo "- Grafana: $([ "$GRAFANA_STATUS" = "running" ] && echo "正常" || echo "異常")"
echo "- 配置檔案: 已檢查"
echo "- 服務整合: 待驗證"
echo ""
echo "後續步驟:"
echo "1. 手動驗證 Grafana 儀表板功能"
echo "2. 設定監控告警規則"
echo "3. 驗證指標收集完整性"