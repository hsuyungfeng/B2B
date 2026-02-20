import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mocktail/mocktail.dart';
import 'package:admin_panel/features/billing/providers/billing_provider.dart';
import 'package:admin_panel/features/billing/presentation/pages/billing_page.dart';
import 'package:shared_lib/services/pb_service.dart';

/// 簡單的煙霧測試，只驗證頁面可以正常構建而不崩潰
void main() {
  testWidgets('BillingPage 煙霧測試 - 頁面構建', (WidgetTester tester) async {
    // 創建一個簡單的模擬狀態
    final mockState = BillingState(
      records: [
        BillingRecord(
          id: 'billing_1',
          invoiceNumber: 'INV-2026-001',
          userName: '測試供應商',
          userType: UserType.supplier,
          amount: 1000.0,
          feeRate: 5.0,
          period: '2026-02',
          status: BillingStatus.pending,
          dueDate: DateTime.now().add(const Duration(days: 30)),
          createdAt: DateTime.now(),
        ),
      ],
      isLoading: false,
      error: null,
    );

    // 創建模擬的 notifier
    final mockPbService = MockPbService();
    final mockNotifier = MockBillingNotifier(mockPbService, mockState);

    // 設定 Provider 覆寫
    final override = billingProvider.overrideWith((ref) => mockNotifier);

    // 構建測試用的小部件
    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: const MaterialApp(
          home: BillingPage(),
        ),
      ),
    );

    // 等待畫面穩定（不使用 pumpAndSettle 避免 timeout）
    await tester.pump();

    // 驗證頁面標題存在
    expect(find.text('平台費用管理'), findsOneWidget);

    // 驗證至少有一個帳單記錄顯示
    expect(find.text('INV-2026-001'), findsOneWidget);
    expect(find.text('測試供應商'), findsOneWidget);
  });

  testWidgets('BillingPage 煙霧測試 - 載入狀態', (WidgetTester tester) async {
    // 載入中的狀態
    final loadingState = BillingState(
      records: [],
      isLoading: true,
      error: null,
    );

    final mockPbService = MockPbService();
    final mockNotifier = MockBillingNotifier(mockPbService, loadingState);
    final override = billingProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: const MaterialApp(
          home: BillingPage(),
        ),
      ),
    );

    await tester.pump();

    // 驗證載入指示器顯示
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
  });

  testWidgets('BillingPage 煙霧測試 - 錯誤狀態', (WidgetTester tester) async {
    // 錯誤狀態
    final errorState = BillingState(
      records: [],
      isLoading: false,
      error: '測試錯誤訊息',
    );

    final mockPbService = MockPbService();
    final mockNotifier = MockBillingNotifier(mockPbService, errorState);
    final override = billingProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: const MaterialApp(
          home: BillingPage(),
        ),
      ),
    );

    await tester.pump();

    // 驗證錯誤訊息顯示
    expect(find.text('測試錯誤訊息'), findsOneWidget);
  });
}

class MockPbService extends Mock implements PbService {}

/// 模擬的 BillingNotifier
class MockBillingNotifier extends BillingNotifier {
  MockBillingNotifier(PbService pbService, BillingState initialState)
      : super(pbService) {
    state = initialState;
  }

  @override
  Future<void> loadRecords({bool refresh = false}) async {
    // 立即完成
    return Future.value();
  }

  @override
  Future<void> searchRecords(String query) async {
    // 立即完成
    return Future.value();
  }

  @override
  Future<void> filterByStatus(BillingStatus? status) async {
    // 立即完成
    return Future.value();
  }

  @override
  Future<void> loadMore() async {
    // 立即完成
    return Future.value();
  }

  @override
  Future<void> updateRecordStatus(String recordId, BillingStatus status) async {
    // 立即完成
    return Future.value();
  }

  @override
  Future<Map<String, dynamic>> getStatistics() async {
    // 返回模擬統計數據
    return {
      'pending': 1500.0,
      'paid': 5000.0,
      'overdue': 300.0,
      'total': 6800.0,
    };
  }
}
