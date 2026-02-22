# Gemin 統購雲平台 - 測試策略與品質保證

## 📋 測試策略概述

Gemin 統購雲平台採用多層次測試策略，確保系統的可靠性、安全性和性能。測試涵蓋單元測試、整合測試、端對端測試和用戶驗收測試。

## 🎯 測試目標與範圍

### 1. 測試目標
- **功能正確性**: 確保所有業務功能正常運作
- **資料完整性**: 驗證資料正確儲存、處理和顯示
- **系統性能**: 確保系統在預期負載下穩定運行
- **安全性**: 驗證系統安全防護機制
- **使用者體驗**: 確保界面直觀易用
- **跨平台兼容性**: 驗證各平台應用程式正常運作

### 2. 測試範圍
| 測試類型 | 涵蓋範圍 | 測試頻率 | 負責團隊 |
|----------|----------|----------|----------|
| 單元測試 | 個別函數、方法、元件 | 每次提交 | 開發團隊 |
| 整合測試 | 模組間整合、API 端點 | 每日建置 | QA 團隊 |
| 端對端測試 | 完整使用者流程 | 每週 | QA 團隊 |
| 性能測試 | 系統負載、壓力測試 | 每季 | 性能團隊 |
| 安全測試 | 漏洞掃描、滲透測試 | 每季 | 安全團隊 |
| UAT 測試 | 使用者驗收測試 | 版本發布前 | 產品團隊 |

## 🧪 測試類型詳解

### 1. 單元測試 (Unit Testing)

#### 測試框架
- **Flutter/Dart**: `flutter_test`, `mockito`
- **Go (PocketBase Hooks)**: `testing` 標準庫
- **Python (測試腳本)**: `pytest`, `unittest`

#### 測試覆蓋率目標
| 元件類型 | 行覆蓋率目標 | 分支覆蓋率目標 |
|----------|--------------|----------------|
| 業務邏輯 | ≥ 90% | ≥ 85% |
| 資料模型 | ≥ 95% | ≥ 90% |
| API 服務 | ≥ 85% | ≥ 80% |
| UI 元件 | ≥ 80% | ≥ 75% |

#### 單元測試範例
```dart
// Flutter 單元測試範例
test('商品價格計算應正確', () {
  final product = Product(
    basePrice: 100,
    quantity: 5,
  );
  
  expect(product.totalPrice, 500);
  expect(product.withDiscount(0.1), 450);
});

// Go 單元測試範例
func TestCalculateOrderTotal(t *testing.T) {
  order := Order{
    UnitPrice: 150,
    Quantity: 10,
  }
  
  total := order.CalculateTotal()
  if total != 1500 {
    t.Errorf("期望總價 1500，但得到 %f", total)
  }
}
```

### 2. 整合測試 (Integration Testing)

#### 測試重點
- API 端點功能驗證
- 資料庫操作整合
- 外部服務整合（支付、簡訊、郵件）
- 跨模組資料流

#### 整合測試環境
```yaml
# docker-compose.test.yml
version: '3.8'
services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: gemin_test
      POSTGRES_USER: test_user
      POSTGRES_PASSWORD: test_password
  
  pocketbase:
    build: .
    environment:
      PB_DB_TYPE: postgres
      PB_DB_HOST: postgres
      PB_DB_NAME: gemin_test
      PB_DB_USER: test_user
      PB_DB_PASS: test_password
    depends_on:
      - postgres
```

#### API 整合測試範例
```dart
// API 整合測試
test('供應商應能建立商品', () async {
  final apiClient = ApiClient(baseUrl: testBaseUrl);
  await apiClient.login('supplier1@test.com', 'password123');
  
  final product = ProductRequest(
    title: '測試商品',
    basePrice: 100,
    capacity: 100,
    status: 'draft',
  );
  
  final response = await apiClient.createProduct(product);
  
  expect(response.statusCode, 200);
  expect(response.data['title'], '測試商品');
  expect(response.data['supplier_id'], isNotEmpty);
});
```

### 3. 端對端測試 (End-to-End Testing)

#### 測試工具
- **Flutter**: `integration_test` 套件
- **Web**: `Playwright`, `Cypress`
- **Mobile**: `Appium`, `Detox`

#### E2E 測試場景
```dart
// 供應商完整流程 E2E 測試
testWidgets('供應商從註冊到建立商品完整流程', (tester) async {
  // 1. 啟動應用程式
  await tester.pumpWidget(const SupplierApp());
  
  // 2. 註冊新帳號
  await tester.tap(find.text('註冊'));
  await tester.pumpAndSettle();
  
  await tester.enterText(find.byKey(const Key('email')), 'supplier@test.com');
  await tester.enterText(find.byKey(const Key('password')), 'Test123!@#');
  await tester.tap(find.text('下一步'));
  await tester.pumpAndSettle();
  
  // 3. 填寫公司資料
  await tester.enterText(find.byKey(const Key('companyName')), '測試公司');
  await tester.tap(find.text('完成註冊'));
  await tester.pumpAndSettle();
  
  // 4. 建立商品
  await tester.tap(find.text('新增商品'));
  await tester.pumpAndSettle();
  
  await tester.enterText(find.byKey(const Key('productTitle')), '測試商品');
  await tester.tap(find.text('發布商品'));
  await tester.pumpAndSettle();
  
  // 5. 驗證結果
  expect(find.text('測試商品'), findsOneWidget);
  expect(find.text('商品建立成功'), findsOneWidget);
});
```

### 4. 性能測試 (Performance Testing)

#### 測試工具
- **負載測試**: `k6`, `locust`, `wrk`
- **壓力測試**: `JMeter`, `Gatling`
- **監控工具**: `Prometheus`, `Grafana`

#### 性能基準
| 指標 | 目標值 | 測試方法 |
|------|--------|----------|
| API 回應時間 (p95) | < 200ms | 模擬 100 並發使用者 |
| 頁面載入時間 | < 3s | Lighthouse 測試 |
| 資料庫查詢時間 | < 100ms | 壓力測試查詢 |
| 並發使用者數 | > 1000 | 逐步增加負載 |
| 系統可用性 | > 99.9% | 持續監控 |

#### 性能測試腳本 (k6)
```javascript
// load-test.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '1m', target: 50 },   // 漸增到 50 使用者
    { duration: '3m', target: 50 },   // 維持 50 使用者
    { duration: '1m', target: 100 },  // 漸增到 100 使用者
    { duration: '3m', target: 100 },  // 維持 100 使用者
    { duration: '1m', target: 0 },    // 漸減到 0
  ],
  thresholds: {
    http_req_duration: ['p(95)<200'], // 95% 請求 < 200ms
    http_req_failed: ['rate<0.01'],   // 錯誤率 < 1%
  },
};

export default function() {
  // 登入請求
  const loginRes = http.post('https://api.gemin-platform.com/api/collections/suppliers_auth/auth-with-password', {
    identity: 'supplier1@test.com',
    password: 'test123',
  });
  
  check(loginRes, {
    '登入成功': (r) => r.status === 200,
    '取得 token': (r) => r.json('token') !== null,
  });
  
  const token = loginRes.json('token');
  const headers = { 'Authorization': token };
  
  // 查詢商品列表
  const productsRes = http.get('https://api.gemin-platform.com/api/collections/b2b_products/records', {
    headers: headers,
  });
  
  check(productsRes, {
    '取得商品列表': (r) => r.status === 200,
    '有商品資料': (r) => r.json('items').length > 0,
  });
  
  sleep(1);
}
```

### 5. 安全測試 (Security Testing)

#### 測試項目
| 安全領域 | 測試方法 | 測試工具 |
|----------|----------|----------|
| 注入攻擊 | SQL 注入測試 | OWASP ZAP, sqlmap |
| 認證授權 | 權限提升測試 | Burp Suite |
| 敏感資料 | 資料洩漏測試 | TruffleHog |
| API 安全 | API 漏洞掃描 | Postman, Insomnia |
| 設定安全 | 配置審查 | Docker Scout |

#### 安全測試檢查清單
```yaml
# security-test-checklist.yml
authentication:
  - 強制密碼政策
  - 帳號鎖定機制
  - 兩步驟驗證
  - Session 管理安全

authorization:
  - 最小權限原則
  - API 端點權限驗證
  - 角色基礎存取控制

data_protection:
  - 傳輸層加密 (TLS)
  - 敏感資料加密
  - 輸入驗證與過濾

api_security:
  - 速率限制
  - 輸入驗證
  - 輸出編碼
  - CORS 配置
```

## 📊 測試管理與執行

### 1. 測試環境管理

#### 環境配置
| 環境 | 用途 | 資料 | 自動化 |
|------|------|------|--------|
| **開發環境** | 開發者測試 | 開發資料 | 本地執行 |
| **測試環境** | 整合測試 | 測試資料 | CI/CD 自動執行 |
| **預發布環境** | UAT 測試 | 生產樣本資料 | 手動 + 自動 |
| **生產環境** | 監控與驗證 | 真實資料 | 僅監控 |

#### 測試資料管理
```sql
-- 測試資料生成腳本
INSERT INTO suppliers_auth (email, password, company_name, status)
VALUES 
  ('supplier1@test.com', 'hashed_password', '測試供應商一', 'active'),
  ('supplier2@test.com', 'hashed_password', '測試供應商二', 'active');

-- 商品測試資料
INSERT INTO b2b_products (supplier_id, title, base_price, status)
SELECT id, '測試商品', 100, 'active'
FROM suppliers_auth 
WHERE email = 'supplier1@test.com';
```

### 2. 測試執行流程

#### CI/CD 測試流程
```yaml
# GitHub Actions 測試工作流
name: Test Suite

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  unit-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Flutter
        uses: subosito/flutter-action@v2
        with:
          flutter-version: '3.19.x'
          
      - name: Run unit tests
        run: flutter test --coverage
        
      - name: Upload coverage
        uses: codecov/codecov-action@v3
        with:
          file: ./coverage/lcov.info
  
  integration-tests:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:15-alpine
        env:
          POSTGRES_DB: gemin_test
          POSTGRES_USER: test_user
          POSTGRES_PASSWORD: test_password
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
          
    steps:
      - uses: actions/checkout@v4
      
      - name: Start PocketBase test instance
        run: |
          docker-compose -f docker-compose.test.yml up -d
          sleep 10  # 等待服務啟動
          
      - name: Run integration tests
        run: python3 -m pytest tests/integration/ -v
        
      - name: Stop services
        run: docker-compose -f docker-compose.test.yml down
```

### 3. 測試報告與指標

#### 測試指標追蹤
| 指標 | 計算方式 | 目標值 |
|------|----------|--------|
| **測試覆蓋率** | (已測試程式碼行數 / 總程式碼行數) × 100% | ≥ 85% |
| **通過率** | (通過測試案例數 / 總測試案例數) × 100% | ≥ 95% |
| **缺陷密度** | 發現缺陷數 / 千行程式碼 | ≤ 1.0 |
| **測試執行時間** | 完整測試套件執行時間 | < 15分鐘 |
| **回歸缺陷率** | 回歸缺陷數 / 總缺陷數 | ≤ 5% |

#### 測試報告範例
```markdown
# 測試報告 - 版本 1.2.0

## 測試概覽
- **測試期間**: 2026-02-15 至 2026-02-19
- **測試版本**: v1.2.0 (build #1234)
- **測試環境**: 測試環境 (test.gemin-platform.com)

## 測試結果統計
| 測試類型 | 總案例數 | 通過數 | 失敗數 | 跳過數 | 通過率 |
|----------|----------|--------|--------|--------|--------|
| 單元測試 | 452 | 448 | 4 | 0 | 99.1% |
| 整合測試 | 128 | 125 | 3 | 0 | 97.7% |
| E2E 測試 | 56 | 54 | 2 | 0 | 96.4% |
| **總計** | **636** | **627** | **9** | **0** | **98.6%** |

## 測試覆蓋率
- **行覆蓋率**: 87.3% (目標: 85%)
- **分支覆蓋率**: 82.1% (目標: 80%)
- **函數覆蓋率**: 89.5% (目標: 85%)

## 發現缺陷
| 嚴重等級 | 數量 | 已修復 | 待修復 |
|----------|------|--------|--------|
| 緊急 (P1) | 0 | 0 | 0 |
| 高 (P2) | 2 | 2 | 0 |
| 中 (P3) | 5 | 5 | 0 |
| 低 (P4) | 2 | 1 | 1 |

## 性能測試結果
- API 回應時間 (p95): 156ms (目標: <200ms)
- 頁面載入時間: 2.3s (目標: <3s)
- 並發使用者支援: 1200 (目標: >1000)

## 安全測試結果
- OWASP Top 10 漏洞: 0
- 安全配置問題: 2 (低風險)
- 資料保護: 通過

## 建議與後續行動
1. 提高分支覆蓋率至 85%
2. 修復剩餘的低優先級缺陷
3. 優化資料庫查詢性能
4. 更新安全配置設定

## 發布建議
✅ **建議發布** - 所有關鍵測試通過，性能達標，安全風險低。
```

## 🧩 測試自動化框架

### 1. 測試自動化架構

```
test-automation/
├── unit/                 # 單元測試
│   ├── flutter/         # Flutter 單元測試
│   ├── go/              # Go 單元測試
│   └── python/          # Python 單元測試
├── integration/         # 整合測試
│   ├── api/            # API 整合測試
│   ├── database/       # 資料庫整合測試
│   └── external/       # 外部服務整合測試
├── e2e/                # 端對端測試
│   ├── web/            # Web E2E 測試
│   ├── mobile/         # Mobile E2E 測試
│   └── cross-platform/ # 跨平台測試
├── performance/        # 性能測試
│   ├── load/           # 負載測試腳本
│   ├── stress/         # 壓力測試腳本
│   └── benchmark/      # 基準測試
└── security/           # 安全測試
    ├── scanning/       # 漏洞掃描
    └── penetration/    # 滲透測試
```

### 2. 測試資料工廠

```dart
// 測試資料工廠範例
class TestDataFactory {
  static SupplierAuth createSupplier({
    String email = 'supplier@test.com',
    String companyName = '測試供應商',
  }) {
    return SupplierAuth(
      email: email,
      password: 'hashed_password',
      companyName: companyName,
      taxId: '12345678',
      status: 'active',
    );
  }
  
  static B2BProduct createProduct({
    String supplierId,
    String title = '測試商品',
    double basePrice = 100,
  }) {
    return B2BProduct(
      supplierId: supplierId,
      title: title,
      basePrice: basePrice,
      capacity: 100,
      status: 'active',
      timeStart: DateTime.now(),
      timeEnd: DateTime.now().add(const Duration(days: 30)),
    );
  }
}
```

### 3. 測試工具與套件

#### 必備測試工具
```yaml
dependencies:
  # Flutter 測試
  flutter_test:
    sdk: flutter
  mockito: ^5.4.0
  integration_test:
    sdk: flutter
  
  # API 測試
  dio: ^5.3.0
  http: ^0.13.5
  
  # 測試資料
  faker: ^2.0.0
  
dev_dependencies:
  # 程式碼品質
  very_good_analysis: ^5.0.0
  
  # 性能測試
  flutter_driver:
    sdk: flutter
```

## 📈 品質保證流程

### 1. 品質關卡 (Quality Gates)

#### 發布前必須通過的檢查
| 關卡 | 檢查項目 | 通過標準 |
|------|----------|----------|
| **程式碼品質** | 靜態分析、lint 檢查 | 無嚴重問題 |
| **測試覆蓋率** | 行覆蓋率、分支覆蓋率 | ≥ 85% |
| **測試通過率** | 單元、整合、E2E 測試 | ≥ 95% |
| **性能基準** | API 回應時間、頁面載入 | 達標 |
| **安全掃描** | 漏洞掃描、依賴檢查 | 無高風險問題 |
| **文件完整性** | API 文件、使用者文件 | 完整 |

#### 品質關卡自動化檢查
```yaml
# quality-gates.yml
quality_gates:
  code_quality:
    linter: 
      max_issues: 0
      severity: error
    
    complexity:
      max_cyclomatic_complexity: 10
      max_cognitive_complexity: 15
  
  test_coverage:
    line_coverage: 85
    branch_coverage: 80
    function_coverage: 85
  
  test_results:
    unit_tests_pass_rate: 95
    integration_tests_pass_rate: 90
    e2e_tests_pass_rate: 85
  
  performance:
    api_response_time_p95: 200  # ms
    page_load_time: 3000        # ms
  
  security:
    critical_vulnerabilities: 0
    high_vulnerabilities: 0
```

### 2. 缺陷管理流程

#### 缺陷生命週期
```
發現缺陷 → 記錄與分類 → 指派與優先排序 → 修復與驗證 → 關閉
```

#### 缺陷嚴重等級定義
| 等級 | 定義 | 解決時限 | 範例 |
|------|------|----------|------|
| **P1 (緊急)** | 系統完全無法使用 | 4小時內 | 服務中斷、資料遺失 |
| **P2 (高)** | 核心功能失效 | 24小時內 | 無法下單、支付失敗 |
| **P3 (中)** | 非核心功能問題 | 3天內 | 報表顯示錯誤、UI 問題 |
| **P4 (低)** | 輕微問題、改進建議 | 下版本 | 錯字、顏色調整 |

### 3. 持續改進機制

#### 回顧會議 (Retrospective)
- **頻率**: 每兩週一次
- **參與者**: 開發團隊、QA 團隊、產品負責人
- **議程**:
  1. 上週測試結果回顧
  2. 缺陷根本原因分析
  3. 測試流程改進建議
  4. 下週測試重點規劃

#### 品質指標追蹤
```sql
-- 品質指標追蹤查詢
SELECT 
  DATE_TRUNC('week', created_at) as week,
  COUNT(*) as total_defects,
  COUNT(CASE WHEN severity = 'P1' THEN 1 END) as p1_defects,
  COUNT(CASE WHEN severity IN ('P1', 'P2') THEN 1 END) as critical_defects,
  AVG(time_to_resolve) as avg_resolution_time
FROM defects
WHERE created_at >= NOW() - INTERVAL '90 days'
GROUP BY DATE_TRUNC('week', created_at)
ORDER BY week DESC;
```

## 🚀 最佳實踐指南

### 1. 測試撰寫最佳實踐

#### 可維護的測試
```dart
// 好的測試範例
test('供應商建立商品時應驗證必要欄位', () {
  // 1. 準備測試資料 (Arrange)
  final supplier = TestDataFactory.createSupplier();
  final invalidProduct = Product(
    title: '',  // 空白標題
    basePrice: -100,  // 負價格
  );
  
  // 2. 執行測試動作 (Act)
  final validationResult = ProductValidator.validate(invalidProduct);
  
  // 3. 驗證結果 (Assert)
  expect(validationResult.isValid, false);
  expect(validationResult.errors, contains('標題不能為空'));
  expect(validationResult.errors, contains('價格必須大於0'));
});

// 避免的測試反模式
test('不要這樣寫測試', () async {
  // 反模式1: 測試過於複雜
  // 反模式2: 依賴外部狀態
  // 反模式3: 非確定性測試
  // 反模式4: 忽略邊界情況
});
```

#### 測試命名規範
```
✅ 好的命名:
test('供應商建立商品時應驗證必要欄位')
test('當庫存為0時商品狀態應變更為售罄')
test('訂單總價應等於單價乘以數量')

❌ 不好的命名:
test('test1')
test('供應商測試')
test('商品功能')
```

### 2. 測試資料管理最佳實踐

#### 測試資料原則
1. **獨立性**: 每個測試使用獨立的測試資料
2. **可重現性**: 測試結果不依賴外部狀態
3. **簡單性**: 使用最少的資料測試功能
4. **代表性**: 測試資料應反映真實使用場景

#### 測試資料清理
```dart
// 測試前後清理資料
setUp(() async {
  await TestDatabase.clean();
  await TestDatabase.seed();
});

tearDown(() async {
  await TestDatabase.clean();
});

test('測試案例', () async {
  // 測試使用獨立的資料
  final testData = await TestDataFactory.createTestScenario();
  // ...
});
```

### 3. 測試執行最佳實踐

#### 測試執行策略
- **並行執行**: 充分利用資源加速測試
- **優先排序**: 先執行重要測試
- **增量測試**: 只測試變更的程式碼
- **快取結果**: 快取未變更的測試結果

#### 測試執行優化
```yaml
# GitHub Actions 並行測試
jobs:
  unit-tests:
    strategy:
      matrix:
        shard: [1, 2, 3, 4]
    steps:
      - name: Run unit tests (shard ${{ matrix.shard }})
        run: flutter test --shard-index=${{ matrix.shard }} --total-shards=4
```

## 📝 測試文件與培訓

### 1. 測試文件清單

#### 必須維護的文件
- **測試策略文件** (本文檔)
- **測試計劃文件** (每個版本)
- **測試案例文件** (詳細測試步驟)
- **測試環境設定指南**
- **測試工具使用手冊**
- **缺陷管理流程文件**

#### 測試文件範本
```markdown
# 測試案例文件範本

## 測試案例 ID
TC-001

## 測試案例名稱
供應商註冊功能測試

## 測試類型
功能測試

## 優先級
高

## 前置條件
1. 供應商應用程式已安裝
2. 網路連線正常

## 測試步驟
1. 開啟供應商應用程式
2. 點擊「註冊」按鈕
3. 填寫註冊表單
4. 點擊「提交」按鈕

## 預期結果
1. 註冊成功，顯示成功訊息
2. 自動跳轉到登入頁面
3. 收到驗證郵件（可選）

## 實際結果
[測試執行後填寫]

## 測試狀態
通過 / 失敗 / 阻塞

## 備註
[任何額外資訊]
```

### 2. 團隊培訓計劃

#### 測試技能培訓
| 培訓主題 | 對象 | 頻率 | 內容 |
|----------|------|------|------|
| 測試基礎 | 新進人員 | 每季 | 測試概念、工具使用 |
| 進階測試 | 資深人員 | 每半年 | 性能測試、安全測試 |
| 測試自動化 | 開發人員 | 每季 | 測試框架、CI/CD |
| 測試管理 | 測試負責人 | 每年 | 測試策略、品質管理 |

#### 知識分享機制
- **技術分享會**: 每月一次測試相關主題分享
- **程式碼審查**: 測試程式碼納入常規審查
- **測試工作坊**: 實際操作練習
- **線上資源**: 內部知識庫、學習材料

---

**文件版本**: 1.0.0  
**最後更新**: 2026-02-20  
**適用對象**: 開發團隊、QA 團隊、產品團隊  
**文件狀態**: ✅ 生效中  
**下個審查**: 2026-03-20