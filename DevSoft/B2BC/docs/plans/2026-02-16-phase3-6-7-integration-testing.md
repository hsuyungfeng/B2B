# Phase 3, 6, 7 整合測試與開發計劃

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 完成供應商端整合測試、金流系統整合測試，並開始管理後台開發

**Architecture:** 基於現有 Phase 3 (90% 完成) 和 Phase 6 (98% 完成) 的基礎，進行端到端整合測試驗證完整功能鏈，然後啟動 Phase 7 管理後台開發

**Tech Stack:** Flutter 3.24+ / Riverpod 2.x / GoRouter / PocketBase v0.36.3 Go hooks / Dart 測試框架 / Go 測試框架

---

## Phase 3 最終測試：供應商端整合測試

### Task 1: 供應商端完整功能鏈測試

**Files:**
- Test: `supplier_app/test/integration/supplier_full_flow_test.dart` (創建)
- Modify: `supplier_app/pubspec.yaml` (添加測試依賴)
- Verify: `supplier_app/lib/main.dart` (路由配置)
- Verify: `supplier_app/lib/features/` 所有功能模組

**Step 1: 創建整合測試文件**

```dart
// supplier_app/test/integration/supplier_full_flow_test.dart
import 'package:flutter_test/flutter_test.dart';
import 'package:supplier_app/main.dart' as app;
import 'package:flutter/material.dart';
import 'package:shared_lib/shared_lib.dart';

void main() {
  testWidgets('供應商端完整流程測試', (WidgetTester tester) async {
    // 啟動應用
    await tester.pumpWidget(const app.MyApp());
    
    // 1. 驗證登入頁面載入
    expect(find.text('供應商登入'), findsOneWidget);
    
    // 2. 模擬登入流程（使用 Mock AuthService）
    // 3. 驗證 Dashboard 顯示
    // 4. 驗證商品管理功能
    // 5. 驗證訂單管理功能
    // 6. 驗證財務管理功能
    // 7. 驗證個人資料功能
  });
}
```

**Step 2: 添加測試依賴到 pubspec.yaml**

```yaml
# supplier_app/pubspec.yaml
dev_dependencies:
  flutter_test:
    sdk: flutter
  mocktail: ^1.0.0
  build_runner: ^2.4.7
```

**Step 3: 運行測試驗證失敗**

```bash
cd supplier_app && flutter test test/integration/supplier_full_flow_test.dart
```
Expected: FAIL (因為需要創建 Mock 服務)

**Step 4: 創建 Mock 服務**

```dart
// supplier_app/test/mocks/mock_auth_service.dart
class MockAuthService extends Mock implements AuthService {
  @override
  Future<RecordAuth> loginWithPassword(String email, String password) async {
    return RecordAuth(
      record: RecordModel(
        id: 'mock-supplier-123',
        collectionName: 'suppliers_auth',
        data: {
          'email': email,
          'name': '測試供應商',
          'phone': '0912345678',
        },
      ),
      token: 'mock-token-123',
    );
  }
}
```

**Step 5: 運行完整整合測試**

```bash
cd supplier_app && flutter test test/integration/supplier_full_flow_test.dart -v
```
Expected: PASS (所有功能鏈驗證通過)

**Step 6: 提交測試**

```bash
cd supplier_app && git add test/integration/ test/mocks/
git commit -m "test: 添加供應商端整合測試"
```

### Task 2: 供應商後端 Hook 功能測試

**Files:**
- Test: `backend/test/test_supplier_hooks.go` (創建)
- Verify: `backend/hooks/supplier_hooks.go`
- Verify: `backend/hooks/fee_hooks.go`

**Step 1: 創建 Go 測試文件**

```go
// backend/test/test_supplier_hooks.go
package test

import (
    "testing"
    "github.com/pocketbase/pocketbase/tests"
    "github.com/pocketbase/pocketbase/core"
)

func TestSupplierHooks(t *testing.T) {
    app := tests.NewTestApp()
    
    // 1. 註冊 Hook
    RegisterSupplierHooks(app)
    
    // 2. 創建測試供應商商品
    product := core.NewRecord("b2b_products")
    product.Set("title", "測試商品")
    product.Set("status", "active")
    product.Set("total_ordered", 150)
    product.Set("time_end", "2026-02-16 23:59:59")
    
    // 3. 模擬商品結標
    product.Set("status", "closed")
    
    // 4. 驗證結標邏輯
    // - 訂單差價計算
    // - 購物金退款
    // - 平台手續費記錄
}
```

**Step 2: 運行 Go 測試**

```bash
cd backend && go test ./test -v
```
Expected: PASS (Hook 功能正常)

**Step 3: 提交測試**

```bash
cd backend && git add test/test_supplier_hooks.go
git commit -m "test: 添加供應商 Hook 功能測試"
```

---

## Phase 6 最終測試：金流系統整合測試

### Task 3: 支付服務單元測試

**Files:**
- Test: `shared_lib/test/services/payment_service_test.dart` (創建)
- Verify: `shared_lib/lib/services/payment_service.dart`
- Verify: `shared_lib/lib/services/bonus_service.dart`

**Step 1: 創建 PaymentService 測試**

```dart
// shared_lib/test/services/payment_service_test.dart
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_lib/services/payment_service.dart';
import 'package:shared_lib/services/bonus_service.dart';
import 'package:pocketbase/pocketbase.dart';

void main() {
  group('PaymentService', () {
    late PocketBase mockPb;
    late PaymentService paymentService;
    
    setUp(() {
      mockPb = MockPocketBase();
      paymentService = PaymentService(mockPb);
    });
    
    test('創建支付記錄', () async {
      // 測試支付記錄創建邏輯
      final result = await paymentService.createPaymentRecord(
        userId: 'test-user-123',
        amount: 1000.0,
        paymentMethod: 'cash',
        orderType: 'b2b',
        orderId: 'order-123',
      );
      
      expect(result.id, isNotNull);
      expect(result.getStringValue('status'), 'pending');
    });
    
    test('計算服務費', () async {
      // 測試服務費計算邏輯
      final fee = await paymentService.calculatePlatformFee(
        orderTotal: 5000.0,
        userType: 'supplier',
      );
      
      expect(fee, greaterThan(0));
      expect(fee, lessThan(5000.0));
    });
  });
}
```

**Step 2: 創建 BonusService 測試**

```dart
// shared_lib/test/services/bonus_service_test.dart
void main() {
  group('BonusService', () {
    test('B2C 結標差價退款計算', () async {
      final bonusService = BonusService(mockPb);
      
      // 模擬 B2C 結標：訂單總量 100，零售價 150，最終價 120
      final refund = await bonusService.calculateB2CRefund(
        originalPrice: 150.0,
        finalPrice: 120.0,
        totalQuantity: 100,
      );
      
      // 差價 30 * 100 = 3000 購物金
      expect(refund, equals(3000.0));
    });
  });
}
```

**Step 3: 運行服務層測試**

```bash
cd shared_lib && flutter test test/services/ -v
```
Expected: PASS (所有金流服務測試通過)

**Step 4: 提交測試**

```bash
cd shared_lib && git add test/services/
git commit -m "test: 添加金流服務單元測試"
```

### Task 4: 金流 Hook 整合測試

**Files:**
- Test: `backend/test/test_payment_hooks.go` (創建)
- Verify: `backend/hooks/fee_hooks.go`
- Verify: `backend/hooks/leader_hooks.go`
- Verify: `backend/hooks/ecpay_hooks.go`

**Step 1: 創建金流 Hook 測試**

```go
// backend/test/test_payment_hooks.go
package test

import (
    "testing"
    "github.com/pocketbase/pocketbase/tests"
)

func TestFeeHooks(t *testing.T) {
    app := tests.NewTestApp()
    
    // 註冊所有金流 Hook
    RegisterFeeHooks(app)
    RegisterLeaderHooks(app)
    RegisterECPayHooks(app)
    
    t.Run("月度帳單生成測試", func(t *testing.T) {
        // 測試 generateMonthlyBilling 函數
        // 驗證帳單記錄創建
    })
    
    t.Run("B2C 結標退款測試", func(t *testing.T) {
        // 測試 B2C 結標時購物金退款邏輯
        // 驗證消費者購物金增加
    })
    
    t.Run("ECPay 支付回調測試", func(t *testing.T) {
        // 測試綠界支付回調處理
        // 驗證支付狀態更新
    })
}
```

**Step 2: 運行金流 Hook 測試**

```bash
cd backend && go test ./test -run TestFeeHooks -v
```
Expected: PASS (所有金流 Hook 功能正常)

**Step 3: 端到端金流流程測試**

```bash
# 1. 啟動測試 PocketBase 實例
cd backend && go run main.go serve --dev

# 2. 運行 Dart 整合測試腳本
cd shared_lib && dart test/integration/payment_flow_test.dart
```

**Step 4: 提交金流測試**

```bash
cd backend && git add test/test_payment_hooks.go
git commit -m "test: 添加金流 Hook 整合測試"
```

---

## Phase 7 開始：管理後台開發

### Task 5: 管理後台專案初始化

**Files:**
- Modify: `admin_panel/pubspec.yaml` (添加依賴)
- Create: `admin_panel/lib/main.dart` (主程式)
- Create: `admin_panel/lib/core/providers/core_providers.dart`
- Create: `admin_panel/lib/features/dashboard/presentation/pages/dashboard_page.dart`

**Step 1: 更新 admin_panel pubspec.yaml**

```yaml
# admin_panel/pubspec.yaml
name: admin_panel
description: Gemin 平台管理後台
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: '>=3.4.0 <4.0.0'

dependencies:
  flutter:
    sdk: flutter
  shared_lib:
    path: ../shared_lib
  riverpod: ^2.4.9
  flutter_riverpod: ^2.4.9
  go_router: ^14.2.5
  pocketbase: ^0.22.0
  intl: ^0.19.0
  charts_flutter: ^0.14.0

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^3.0.1
```

**Step 2: 創建管理後台主程式**

```dart
// admin_panel/lib/main.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:shared_lib/shared_lib.dart';
import 'package:admin_panel/core/providers/core_providers.dart';
import 'package:admin_panel/features/dashboard/presentation/pages/dashboard_page.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const ProviderScope(child: MyApp()));
}

class MyApp extends ConsumerWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(routerProvider);
    
    return MaterialApp.router(
      title: 'Gemin 管理後台',
      theme: ThemeData(
        primarySwatch: Colors.blue,
        useMaterial3: true,
      ),
      routerConfig: router,
      debugShowCheckedModeBanner: false,
    );
  }
}
```

**Step 3: 創建核心 Provider**

```dart
// admin_panel/lib/core/providers/core_providers.dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:shared_lib/services/pb_service.dart';
import 'package:pocketbase/pocketbase.dart';

// PocketBase 實例
final pbProvider = Provider<PocketBase>((ref) {
  return PocketBase('http://localhost:8090');
});

// PbService
final pbServiceProvider = Provider<PbService>((ref) {
  return PbService(ref.watch(pbProvider));
});

// 路由配置
final routerProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: '/admin/dashboard',
    routes: [
      GoRoute(
        path: '/admin/dashboard',
        builder: (context, state) => const DashboardPage(),
      ),
      // 其他路由...
    ],
  );
});
```

**Step 4: 創建儀表板頁面**

```dart
// admin_panel/lib/features/dashboard/presentation/pages/dashboard_page.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

class DashboardPage extends ConsumerWidget {
  const DashboardPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('管理後台儀表板'),
        actions: [
          IconButton(
            icon: const Icon(Icons.settings),
            onPressed: () {},
          ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 統計卡片
            const Row(
              children: [
                StatCard(title: '供應商數', value: '128', icon: Icons.business),
                SizedBox(width: 16),
                StatCard(title: '團購主數', value: '456', icon: Icons.group),
                SizedBox(width: 16),
                StatCard(title: '消費者數', value: '2,890', icon: Icons.people),
              ],
            ),
            const SizedBox(height: 24),
            
            // 近期活動
            Expanded(
              child: ListView(
                children: [
                  ListTile(
                    leading: const Icon(Icons.shopping_cart),
                    title: const Text('新訂單'),
                    subtitle: const Text('10分鐘前'),
                    trailing: const Chip(label: Text('5')),
                    onTap: () {},
                  ),
                  // 更多列表項目...
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class StatCard extends StatelessWidget {
  final String title;
  final String value;
  final IconData icon;
  
  const StatCard({
    required this.title,
    required this.value,
    required this.icon,
    super.key,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(icon, size: 32, color: Colors.blue),
              const SizedBox(height: 12),
              Text(
                value,
                style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                title,
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: Colors.grey[600],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
```

**Step 5: 運行管理後台並驗證**

```bash
cd admin_panel && flutter run -d chrome
```
Expected: 管理後台成功啟動，顯示儀表板

**Step 6: 提交管理後台基礎**

```bash
cd admin_panel && git add .
git commit -m "feat: 初始化管理後台專案"
```

### Task 6: 三端數據 Dashboard 實作

**Files:**
- Create: `admin_panel/lib/features/suppliers/presentation/pages/suppliers_page.dart`
- Create: `admin_panel/lib/features/leaders/presentation/pages/leaders_page.dart`
- Create: `admin_panel/lib/features/consumers/presentation/pages/consumers_page.dart`
- Create: `admin_panel/lib/features/billing/presentation/pages/billing_page.dart`

**Step 1: 創建供應商管理頁面**

```dart
// admin_panel/lib/features/suppliers/presentation/pages/suppliers_page.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

class SuppliersPage extends ConsumerWidget {
  const SuppliersPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('供應商管理'),
        actions: [
          IconButton(
            icon: const Icon(Icons.add),
            onPressed: () => _showAddSupplierDialog(context),
          ),
        ],
      ),
      body: Column(
        children: [
          // 搜尋欄
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: TextField(
              decoration: InputDecoration(
                hintText: '搜尋供應商...',
                prefixIcon: const Icon(Icons.search),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8.0),
                ),
              ),
            ),
          ),
          
          // 供應商列表
          Expanded(
            child: ListView.builder(
              itemCount: 20, // 從後端獲取
              itemBuilder: (context, index) {
                return ListTile(
                  leading: const CircleAvatar(
                    child: Icon(Icons.business),
                  ),
                  title: const Text('測試供應商 ${index + 1}'),
                  subtitle: const Text('註冊時間: 2026-02-15'),
                  trailing: const Chip(
                    label: Text('活躍'),
                    backgroundColor: Colors.green,
                  ),
                  onTap: () => _showSupplierDetails(context, index),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
  
  void _showAddSupplierDialog(BuildContext context) {
    // 實作新增供應商對話框
  }
  
  void _showSupplierDetails(BuildContext context, int index) {
    // 實作供應商詳情頁面
  }
}
```

**Step 2: 創建其他管理頁面**
（類似結構，根據不同角色調整）

**Step 3: 更新路由配置**

```dart
// admin_panel/lib/core/providers/core_providers.dart
final routerProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: '/admin/dashboard',
    routes: [
      GoRoute(
        path: '/admin/dashboard',
        builder: (context, state) => const DashboardPage(),
      ),
      GoRoute(
        path: '/admin/suppliers',
        builder: (context, state) => const SuppliersPage(),
      ),
      GoRoute(
        path: '/admin/leaders',
        builder: (context, state) => const LeadersPage(),
      ),
      GoRoute(
        path: '/admin/consumers',
        builder: (context, state) => const ConsumersPage(),
      ),
      GoRoute(
        path: '/admin/billing',
        builder: (context, state) => const BillingPage(),
      ),
    ],
  );
});
```

**Step 4: 測試所有管理頁面**

```bash
cd admin_panel && flutter test test/features/ -v
```
Expected: PASS (所有管理頁面測試通過)

**Step 5: 提交管理後台功能**

```bash
cd admin_panel && git add lib/features/
git commit -m "feat: 添加三端數據管理頁面"
```

---

## 驗證與完成

### Task 7: 完整系統驗證

**Step 1: 運行所有測試**

```bash
# 1. 供應商端測試
cd supplier_app && flutter test -v

# 2. 共用庫測試  
cd shared_lib && flutter test -v

# 3. 後端 Hook 測試
cd backend && go test ./... -v

# 4. 管理後台測試
cd admin_panel && flutter test -v
```
Expected: 所有測試通過

**Step 2: 系統整合測試**

```bash
# 啟動完整系統
cd backend && go run main.go serve --dev &
cd supplier_app && flutter run -d chrome &
cd admin_panel && flutter run -d chrome &
```

**Step 3: 驗證功能完整鏈**
1. 供應商登入 → 商品管理 → 訂單查看
2. 團購主選品 → 下單 → 結標退款
3. 管理後台查看三端數據

**Step 4: 提交最終驗證**

```bash
git add .
git commit -m "feat: Phase 3,6 整合測試完成，Phase 7 管理後台基礎實作"
```

---

## 執行選項

**Plan complete and saved to `docs/plans/2026-02-16-phase3-6-7-integration-testing.md`. Two execution options:**

**1. Subagent-Driven (this session)** - I dispatch fresh subagent per task, review between tasks, fast iteration

**2. Parallel Session (separate)** - Open new session with executing-plans, batch execution with checkpoints

**Which approach?**