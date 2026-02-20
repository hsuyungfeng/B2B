# Phase 9: 生產環境監控策略

## 執行日期
2026-02-19

## 監控架構目標
為 Gemin 統一團購生態系統提供多層次監控，確保服務可用性、效能與安全性。

## 1. 監控層級與工具選擇

### 1.1 基礎設施監控 (Infrastructure Monitoring)
| 監控項目 | 工具選擇 | 監控指標 | 警報閾值 |
|----------|----------|----------|----------|
| 伺服器 CPU 使用率 | Prometheus + Node Exporter | cpu_usage_percent > 80% 超過 5 分鐘 | 警告: >80%, 嚴重: >95% |
| 記憶體使用率 | Prometheus + Node Exporter | memory_usage_percent > 85% 超過 5 分鐘 | 警告: >85%, 嚴重: >95% |
| 磁碟空間 | Prometheus + Node Exporter | disk_usage_percent > 80% | 警告: >80%, 嚴重: >90% |
| 網路流量 | Prometheus + Node Exporter | network_in/out_bytes_rate | 突發異常流量 |
| 服務可用性 | Blackbox Exporter | HTTP/HTTPS 響應時間 | 響應時間 > 3s 或狀態碼 ≠ 200 |

### 1.2 應用程式監控 (Application Monitoring)
| 監控項目 | 工具選擇 | 監控指標 | 警報閾值 |
|----------|----------|----------|----------|
| PocketBase API 可用性 | Prometheus + Custom Exporter | api_up{endpoint="..."} | 任何端點 down 超過 2 分鐘 |
| API 響應時間 | Prometheus + Custom Exporter | api_response_time_ms | p95 > 2s |
| API 錯誤率 | Prometheus + Custom Exporter | api_error_rate | 錯誤率 > 1% 超過 5 分鐘 |
| 資料庫連線池 | Prometheus + pg_stat | pg_stat_activity_count | 活躍連線 > 最大連線數 80% |
| PostgreSQL 效能 | Prometheus + pg_stat | pg_stat_database_tup_* | 讀寫延遲異常 |

### 1.3 業務指標監控 (Business Metrics)
| 監控項目 | 計算方式 | 監控頻率 | 警報條件 |
|----------|----------|----------|----------|
| 每日訂單量 | `count(b2b_orders) + count(b2c_orders)` | 每 5 分鐘 | 同比下跌 > 30% |
| 支付成功率 | `successful_payments / total_payments` | 每 5 分鐘 | 成功率 < 95% 超過 15 分鐘 |
| 活躍使用者 | `distinct(user_id) from auth_*` | 每小時 | 活躍數 < 預期 50% |
| 平均訂單金額 | `sum(order_amount) / count(orders)` | 每小時 | 異常波動 > ±40% |

## 2. Prometheus 配置範例

```yaml
# prometheus.yml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

scrape_configs:
  - job_name: 'node'
    static_configs:
      - targets: ['localhost:9100']
        labels:
          instance: 'production-server-1'
          role: 'backend'

  - job_name: 'postgresql'
    static_configs:
      - targets: ['localhost:9187']
        labels:
          instance: 'production-db-1'
          role: 'database'

  - job_name: 'pocketbase-api'
    static_configs:
      - targets: ['localhost:8080']
        labels:
          instance: 'pocketbase-api'
          role: 'application'
    metrics_path: '/metrics'
    scheme: 'http'

  - job_name: 'blackbox'
    metrics_path: /probe
    params:
      module: [http_2xx]
    static_configs:
      - targets:
        - https://api.example.com/api/health
        - https://consumer.example.com/api/health
        - https://supplier.example.com/api/health
        - https://leader.example.com/api/health
    relabel_configs:
      - source_labels: [__address__]
        target_label: __param_target
      - source_labels: [__param_target]
        target_label: instance
      - target_label: __address__
        replacement: localhost:9115

alerting:
  alertmanagers:
    - static_configs:
        - targets: ['localhost:9093']
```

## 3. 自定義指標收集 (PocketBase Metrics)

建立 `monitoring/exporter.go`：

```go
package monitoring

import (
	"time"
	"github.com/pocketbase/pocketbase"
	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/promauto"
)

type MetricsCollector struct {
	app *pocketbase.PocketBase
	
	// 自定義指標
	apiRequestsTotal *prometheus.CounterVec
	apiResponseTime  *prometheus.HistogramVec
	dbQueryDuration  *prometheus.HistogramVec
	activeUsers      prometheus.Gauge
	orderVolume      prometheus.Gauge
}

func NewMetricsCollector(app *pocketbase.PocketBase) *MetricsCollector {
	return &MetricsCollector{
		app: app,
		apiRequestsTotal: promauto.NewCounterVec(
			prometheus.CounterOpts{
				Name: "pocketbase_api_requests_total",
				Help: "Total number of API requests",
			},
			[]string{"method", "endpoint", "status"},
		),
		apiResponseTime: promauto.NewHistogramVec(
			prometheus.HistogramOpts{
				Name:    "pocketbase_api_response_time_seconds",
				Help:    "API response time distribution",
				Buckets: prometheus.DefBuckets,
			},
			[]string{"method", "endpoint"},
		),
		activeUsers: promauto.NewGauge(
			prometheus.GaugeOpts{
				Name: "pocketbase_active_users",
				Help: "Number of active users in last 24h",
			},
		),
	}
}

func (mc *MetricsCollector) Start() {
	// 每分鐘收集業務指標
	go func() {
		ticker := time.NewTicker(1 * time.Minute)
		defer ticker.Stop()
		
		for range ticker.C {
			mc.collectBusinessMetrics()
		}
	}()
}

func (mc *MetricsCollector) collectBusinessMetrics() {
	// 收集活躍使用者數
	// 收集訂單量等業務指標
}
```

## 4. Grafana 儀表板配置

### 4.1 基礎設施儀表板
- **伺服器資源使用率**：CPU、記憶體、磁碟、網路
- **服務可用性狀態**：所有端點的 HTTP 狀態
- **資料庫效能**：查詢數、連線數、緩存命中率

### 4.2 應用程式儀表板
- **API 效能**：請求數、錯誤率、響應時間百分位數
- **使用者行為**：活躍使用者、註冊數、登入數
- **業務轉換**：訂單轉換率、支付成功率

### 4.3 業務監控儀表板
- **即時訂單看板**：每分鐘訂單量、金額
- **使用者地理分佈**：地圖顯示使用者位置
- **熱門商品分析**：銷量排名前 10 商品

## 5. 警報規則 (Alertmanager)

```yaml
# alert_rules.yml
groups:
  - name: infrastructure
    rules:
      - alert: HighCPUUsage
        expr: 100 - (avg by(instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100) > 80
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "高 CPU 使用率 (instance {{ $labels.instance }})"
          description: "CPU 使用率超過 80% 已持續 5 分鐘"

      - alert: HighMemoryUsage
        expr: (node_memory_MemTotal_bytes - node_memory_MemAvailable_bytes) / node_memory_MemTotal_bytes * 100 > 85
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "高記憶體使用率 (instance {{ $labels.instance }})"
          description: "記憶體使用率超過 85% 已持續 5 分鐘"

  - name: application
    rules:
      - alert: APIHighErrorRate
        expr: sum(rate(pocketbase_api_requests_total{status=~"5.."}[5m])) / sum(rate(pocketbase_api_requests_total[5m])) > 0.01
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "API 錯誤率過高"
          description: "API 5xx 錯誤率超過 1% 已持續 5 分鐘"

      - alert: APIHighLatency
        expr: histogram_quantile(0.95, sum(rate(pocketbase_api_response_time_seconds_bucket[5m])) by (le, endpoint)) > 2
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "API 高延遲 (endpoint {{ $labels.endpoint }})"
          description: "API 端點 p95 響應時間超過 2 秒"

  - name: business
    rules:
      - alert: LowOrderVolume
        expr: (orders_total{job="business"} offset 24h) / orders_total{job="business"} > 1.3
        for: 1h
        labels:
          severity: warning
        annotations:
          summary: "訂單量異常下跌"
          description: "今日訂單量比昨日同期下降超過 30%"

      - alert: LowPaymentSuccessRate
        expr: payment_success_rate{job="business"} < 0.95
        for: 15m
        labels:
          severity: critical
        annotations:
          summary: "支付成功率過低"
          description: "支付成功率低於 95% 已持續 15 分鐘"
```

## 6. 監控部署架構

```
使用者瀏覽器 → [Nginx Load Balancer] → [PocketBase 應用伺服器] → [PostgreSQL 資料庫]
                                    ↓
                          [Prometheus] ← [Node Exporter, pg_stat]
                                    ↓
                          [Alertmanager] → [Slack/Email/PagerDuty]
                                    ↓
                          [Grafana] ← [Dashboard 視覺化]
```

## 7. 部署步驟

### 7.1 監控堆疊部署
```bash
# 1. 部署 Prometheus
docker run -d --name prometheus \
  -p 9090:9090 \
  -v /path/to/prometheus.yml:/etc/prometheus/prometheus.yml \
  prom/prometheus

# 2. 部署 Grafana
docker run -d --name grafana \
  -p 3000:3000 \
  grafana/grafana

# 3. 部署 Node Exporter
docker run -d --name node-exporter \
  -p 9100:9100 \
  --net="host" \
  --pid="host" \
  quay.io/prometheus/node-exporter

# 4. 部署 PostgreSQL Exporter
docker run -d --name postgres-exporter \
  -p 9187:9187 \
  -e DATA_SOURCE_NAME="postgresql://username:password@localhost:5432/database?sslmode=disable" \
  prometheuscommunity/postgres-exporter
```

### 7.2 PocketBase 指標收集
```bash
# 啟動 PocketBase 時啟用指標收集
./pocketbase serve --metrics-port=8081
```

## 8. 維護與最佳實踐

1. **監控資料保留策略**：
   - Prometheus 資料保留 30 天
   - 重要指標長期儲存到 Thanos 或 Cortex
   - 業務指標匯出到資料庫供分析使用

2. **容量規劃**：
   - 預估每日監控資料量：~500MB/天
   - 根據伺服器數量調整採集頻率
   - 定期清理過期警報記錄

3. **監控驗證**：
   - 每週執行監控系統健康檢查
   - 定期測試警報通道
   - 監控系統本身的監控（meta-monitoring）

## 9. 成本考量

| 組件 | 預估成本 | 備註 |
|------|----------|------|
| 監控伺服器 (2vCPU, 4GB RAM) | $20/月 | 可與應用伺服器共用 |
| 儲存空間 (100GB) | $10/月 | 雲端儲存或本地 NAS |
| 通知服務 (Slack/Email) | $0 | 使用現有服務 |
| **總計** | **$30/月** | 不含人力維護成本 |

## 10. 緊急應變流程

1. **監控系統失效**：
   - 啟用備用監控伺服器
   - 切換到基礎 Nagios/Zabbix 臨時監控
   - 優先恢復業務服務監控

2. **資料遺失**：
   - 從備份恢復 Prometheus 資料
   - 重新部署監控配置
   - 驗證監控資料完整性

---

**文件版本**: 1.0  
**創建日期**: 2026-02-19  
**更新頻率**: 每月審查  
**負責團隊**: DevOps/Infrastructure