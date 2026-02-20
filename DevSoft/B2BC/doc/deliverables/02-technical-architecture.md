# Gemin 統購雲平台 - 技術架構文件

## 🏗️ 系統架構概覽

Gemin 統購雲平台採用微服務架構，分為前端應用層、API 閘道層、業務邏輯層和資料儲存層。

### 整體架構圖

```
┌─────────────────────────────────────────────────────────┐
│                   前端應用層 (Flutter)                    │
├─────────────────────────────────────────────────────────┤
│ 供應商端        團購主端        消費者端        管理後台   │
│ (supplier_app) (leader_app) (consumer_app) (admin_panel) │
└─────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────┐
│                   API 閘道層 (Nginx)                     │
│                HTTPS 終止 + 負載均衡                     │
└─────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────┐
│                業務邏輯層 (PocketBase)                   │
│         API 服務 + 業務規則 + 資料驗證 + Hooks          │
└─────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────┐
│                  資料儲存層 (PostgreSQL)                 │
│            業務資料 + 使用者資料 + 地理資料              │
└─────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────┐
│                 緩存層 (Redis) + 物件儲存                │
│                Session 快取 + 熱門資料                   │
└─────────────────────────────────────────────────────────┘
```

## 🛠️ 技術棧詳細說明

### 1. 後端技術

| 組件 | 技術選擇 | 版本 | 用途 |
|------|----------|------|------|
| **API 框架** | PocketBase (Go) | v0.36.3 | RESTful API、認證授權、檔案管理 |
| **資料庫** | PostgreSQL | 15.x | 關係型資料儲存、地理查詢 |
| **地理擴展** | PostGIS | 3.3.x | 地理位置查詢、距離計算 |
| **緩存** | Redis | 7.x | Session 快取、熱門商品快取 |
| **反向代理** | Nginx | 1.24.x | HTTPS 終止、負載均衡、靜態檔案服務 |
| **容器化** | Docker + Docker Compose | 24.x + 2.x | 環境一致性、快速部署 |
| **監控** | Prometheus + Grafana | 3.x + 10.x | 系統監控、效能指標 |

### 2. 前端技術

| 應用程式 | 框架 | 版本 | 目標平台 |
|----------|------|------|----------|
| **供應商端** | Flutter (Dart) | 3.19.x | iOS、Android、Web |
| **團購主端** | Flutter (Dart) | 3.19.x | iOS、Android、Web |
| **消費者端** | Flutter (Dart) | 3.19.x | iOS、Android、Web |
| **管理後台** | Flutter (Dart) | 3.19.x | Web、桌面應用 |

### 3. 開發工具與流程

| 類別 | 工具 | 用途 |
|------|------|------|
| **版本控制** | Git + GitHub | 程式碼版本管理、協作開發 |
| **持續整合** | GitHub Actions | 自動化測試、建置、部署 |
| **程式碼品質** | Dart Analysis、Flutter Lint | 程式碼靜態分析、風格檢查 |
| **測試框架** | Flutter Test、Mockito | 單元測試、整合測試 |
| **API 測試** | Postman、curl | API 端點測試、文件生成 |
| **文件生成** | Docusaurus、Markdown | 技術文件、API 文件 |

## 📊 系統元件詳解

### 1. PocketBase 後端服務

#### 核心功能
- **RESTful API**: 自動生成 CRUD 端點
- **認證授權**: JWT-based 認證、角色權限控制
- **即時訂閱**: WebSocket 即時資料更新
- **檔案管理**: 圖片、文件上傳與管理
- **日誌記錄**: 存取日誌、錯誤追蹤

#### 資料模型層
```go
// 範例：供應商認證模型
type SupplierAuth struct {
    ID           string    `json:"id"`
    Email        string    `json:"email" validate:"required,email"`
    Password     string    `json:"password" validate:"required,min=8"`
    CompanyName  string    `json:"company_name" validate:"required"`
    TaxID        string    `json:"tax_id" validate:"required"`
    Status       string    `json:"status" default:"pending"`
    CreatedAt    time.Time `json:"created_at"`
    UpdatedAt    time.Time `json:"updated_at"`
}
```

#### Hooks 系統
- **業務邏輯**: 訂單處理、庫存管理、金流計算
- **資料驗證**: 自訂驗證規則、跨欄位檢查
- **事件驅動**: 發送通知、更新統計資料

### 2. PostgreSQL 資料庫設計

#### 資料庫架構
```sql
-- 主要 Schema：gemin_platform
CREATE SCHEMA IF NOT EXISTS gemin_platform;

-- 啟用必要擴展
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS uuid-ossp;
```

#### 資料表分組
1. **認證表**: suppliers_auth、leaders_auth、consumers_auth
2. **B2B 業務表**: b2b_products、b2b_price_tiers、b2b_categories、b2b_orders
3. **B2C 業務表**: b2c_products、b2c_price_tiers、pickup_points、b2c_orders
4. **共用表**: platform_settings、platform_fees、billing_records、bonus_logs、notifications、payment_records

#### 索引策略
- **主鍵索引**: 所有表的主鍵索引
- **外鍵索引**: 所有關聯欄位索引
- **查詢優化**: 地理索引、複合索引、部分索引
- **全文檢索**: 商品名稱、描述的全文檢索索引

### 3. Nginx 反向代理配置

#### 安全配置
```nginx
# HTTPS 強制轉向
server {
    listen 80;
    server_name gemin-platform.com www.gemin-platform.com;
    return 301 https://$server_name$request_uri;
}

# HTTPS 伺服器
server {
    listen 443 ssl http2;
    server_name gemin-platform.com www.gemin-platform.com;
    
    # SSL 憑證
    ssl_certificate /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;
    
    # 安全標頭
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    
    # API 代理
    location /api/ {
        proxy_pass http://pocketbase:8090;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

#### 性能優化
- **Gzip 壓縮**: 文字內容壓縮
- **快取控制**: 靜態資源快取策略
- **連線池**: 後端連線復用
- **負載均衡**: 多實例負載分配

### 4. Flutter 前端架構

#### 分層架構
```
lib/
├── models/          # 資料模型
├── repositories/    # 資料存取層
├── services/        # 業務邏輯層
├── providers/       # 狀態管理
├── views/           # 頁面元件
├── widgets/         # 共用元件
└── utils/           # 工具函數
```

#### 狀態管理 (Riverpod)
```dart
// 供應商商品狀態管理
final supplierProductsProvider = StateNotifierProvider<
  SupplierProductsNotifier, 
  SupplierProductsState
>((ref) {
  return SupplierProductsNotifier(
    productRepository: ref.watch(productRepositoryProvider),
  );
});
```

#### 網路層 (Dio)
```dart
class ApiClient {
  final Dio _dio = Dio(BaseOptions(
    baseUrl: 'https://api.gemin-platform.com',
    connectTimeout: const Duration(seconds: 30),
    receiveTimeout: const Duration(seconds: 30),
  ));
  
  Future<List<Product>> getProducts() async {
    final response = await _dio.get('/api/collections/b2b_products/records');
    return (response.data['items'] as List)
        .map((json) => Product.fromJson(json))
        .toList();
  }
}
```

## 🔗 系統整合點

### 1. 第三方服務整合

| 服務 | 用途 | 整合方式 |
|------|------|----------|
| **Google Maps API** | 地理位置、路線規劃 | REST API + Flutter 插件 |
| **支付閘道** (綠界、藍新) | 金流處理 | Webhook + 伺服器對接 |
| **簡訊服務** (Twilio、國內服務商) | OTP 驗證、通知 | HTTP API |
| **電子郵件服務** (SendGrid、AWS SES) | 行銷郵件、通知 | SMTP + API |
| **CDN** (Cloudflare、AWS CloudFront) | 靜態資源加速 | 域名 CNAME 指向 |

### 2. 資料同步機制

#### 即時同步
- **WebSocket**: PocketBase 即時訂閱
- **資料庫觸發器**: PostgreSQL 觸發器 + 通知
- **事件佇列**: Redis Pub/Sub 事件傳播

#### 批次同步
- **ETL 流程**: 每日資料匯出/匯入
- **報表生成**: 夜間批次處理
- **資料備份**: 定期全量/增量備份

## 📈 系統擴展性設計

### 1. 垂直擴展
- **應用伺服器**: 增加 PocketBase 實例記憶體、CPU
- **資料庫**: PostgreSQL 記憶體調優、查詢優化
- **緩存**: Redis 集群擴展、記憶體增加

### 2. 水平擴展
- **無狀態服務**: PocketBase API 實例水平擴展
- **讀寫分離**: PostgreSQL 主從複製、讀取副本
- **分片策略**: 基於地理區域或使用者 ID 的資料分片

### 3. 微服務拆分路徑
```
Phase 1: 單體架構 (當前)
  ├── PocketBase (所有業務邏輯)
  └── PostgreSQL (所有資料)

Phase 2: 服務拆分
  ├── 使用者服務 (認證、權限)
  ├── 商品服務 (B2B/B2C 商品管理)
  ├── 訂單服務 (訂單處理、物流)
  └── 支付服務 (金流、發票)

Phase 3: 事件驅動架構
  ├── 事件總線 (Kafka/RabbitMQ)
  ├── 服務網格 (Istio/Linkerd)
  └── 容器編排 (Kubernetes)
```

## 🛡️ 安全架構

### 1. 網路安全
- **VPC 隔離**: 公有子網、私有子網分離
- **安全群組**: 最小權限端口開放
- **WAF 防護**: Web 應用防火牆
- **DDoS 防護**: 流量清洗、速率限制

### 2. 應用安全
- **輸入驗證**: 所有 API 端點輸入驗證
- **輸出編碼**: XSS 防護、HTML 轉義
- **會話管理**: JWT 短期 token、刷新機制
- **CSRF 防護**: SameSite Cookie、CSRF token

### 3. 資料安全
- **傳輸加密**: TLS 1.2+ 加密傳輸
- **靜態加密**: 資料庫磁碟加密
- **欄位加密**: 敏感資料應用層加密
- **存取日誌**: 所有資料存取審計日誌

## 📊 效能指標

### 1. 關鍵效能指標 (KPI)

| 指標 | 目標值 | 監測方式 |
|------|--------|----------|
| API 回應時間 (p95) | < 200ms | Prometheus + Grafana |
| 資料庫查詢時間 | < 100ms | PostgreSQL 慢查詢日誌 |
| 系統可用性 | > 99.9% | 心跳檢測 + 警報 |
| 並發使用者數 | > 10,000 | 壓力測試 + 監控 |
| 頁面載入時間 | < 3s | Web Vitals + 使用者監控 |

### 2. 容量規劃

| 資源 | 當前規格 | 擴展閾值 | 擴展動作 |
|------|----------|----------|----------|
| API 伺服器 | 4 vCPU, 8GB RAM | CPU > 70% | 水平擴展 |
| 資料庫 | 8 vCPU, 16GB RAM | 連線數 > 500 | 讀寫分離 |
| 緩存 | 4GB RAM | 記憶體使用 > 80% | Redis 集群 |
| 儲存 | 100GB SSD | 使用率 > 75% | 增加儲存 |

## 🔄 部署架構

### 1. 開發環境
- **本地開發**: Docker Compose 全站環境
- **CI/CD**: GitHub Actions 自動化流程
- **測試環境**: 獨立測試實例、測試資料

### 2. 預發布環境
- **功能測試**: 完整功能驗證
- **性能測試**: 壓力測試、負載測試
- **安全測試**: 滲透測試、漏洞掃描

### 3. 生產環境
- **高可用**: 多可用區部署
- **災難恢復**: 異地備份、快速恢復
- **藍綠部署**: 零停機更新、快速回滾

## 📝 技術決策記錄

### 1. 選擇 PocketBase 的理由
- **快速開發**: 自動生成 API、管理介面
- **內建功能**: 認證、檔案管理、即時訂閱
- **擴展性**: Go 語言、可編寫自訂 Hooks
- **社群支援**: 活躍社群、持續更新

### 2. 選擇 Flutter 的理由
- **跨平台**: 一次開發，多平台部署
- **性能**: 接近原生性能、60fps 動畫
- **生態系統**: 豐富的套件庫、工具鏈
- **開發體驗**: Hot Reload、豐富的 IDE 支援

### 3. 選擇 PostgreSQL + PostGIS 的理由
- **地理功能**: 內建地理資料類型、空間查詢
- **可靠性**: ACID 合規、資料完整性
- **擴展性**: 豐富的擴展、自訂函數
- **效能**: 優化器、索引策略成熟

---

**文件版本**: 1.0.0  
**最後更新**: 2026-02-20  
**技術狀態**: ✅ 生產就緒  
**維護團隊**: Gemin 技術團隊