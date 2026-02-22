import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mocktail/mocktail.dart';
import 'package:admin_panel/features/suppliers/providers/suppliers_provider.dart';
import 'package:admin_panel/features/suppliers/presentation/pages/suppliers_page.dart';
import 'package:shared_lib/services/pb_service.dart';

/// 簡單的煙霧測試，只驗證頁面可以正常構建而不崩潰
void main() {
  testWidgets('SuppliersPage 煙霧測試 - 頁面構建', (WidgetTester tester) async {
    // 設定更大的 viewport 以避免 overflow
    tester.view.physicalSize = const Size(1920, 1080);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    // 創建一個簡單的模擬狀態
    final mockState = SuppliersState(
      suppliers: [
        Supplier(
          id: 'supplier_1',
          name: '測試供應商',
          contactPerson: '張先生',
          phone: '0912345678',
          email: 'test@example.com',
          status: SupplierStatus.active,
          createdAt: DateTime.now(),
        ),
      ],
      isLoading: false,
      error: null,
    );

    // 創建模擬的 notifier
    final mockPbService = MockPbService();
    final mockNotifier = MockSuppliersNotifier(mockPbService, mockState);

    // 設定 Provider 覆寫
    final override = suppliersProvider.overrideWith((ref) => mockNotifier);

    // 構建測試用的小部件
    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: const MaterialApp(
          home: SuppliersPage(),
        ),
      ),
    );

    // 等待畫面穩定（不使用 pumpAndSettle 避免 timeout）
    await tester.pump();

    // 驗證頁面標題存在
    expect(find.text('供應商管理'), findsOneWidget);

    // 驗證至少有一個供應商顯示
    expect(find.text('測試供應商'), findsOneWidget);
  });

  testWidgets('SuppliersPage 煙霧測試 - 載入狀態', (WidgetTester tester) async {
    // 設定更大的 viewport 以避免 overflow
    tester.view.physicalSize = const Size(1920, 1080);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    // 載入中的狀態
    final loadingState = SuppliersState(
      suppliers: [],
      isLoading: true,
      error: null,
    );

    final mockPbService = MockPbService();
    final mockNotifier = MockSuppliersNotifier(mockPbService, loadingState);
    final override = suppliersProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: const MaterialApp(
          home: SuppliersPage(),
        ),
      ),
    );

    await tester.pump();

    // 驗證載入指示器顯示
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
  });

  testWidgets('SuppliersPage 煙霧測試 - 錯誤狀態', (WidgetTester tester) async {
    // 設定更大的 viewport 以避免 overflow
    tester.view.physicalSize = const Size(1920, 1080);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    // 錯誤狀態
    final errorState = SuppliersState(
      suppliers: [],
      isLoading: false,
      error: '測試錯誤訊息',
    );

    final mockPbService = MockPbService();
    final mockNotifier = MockSuppliersNotifier(mockPbService, errorState);
    final override = suppliersProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: const MaterialApp(
          home: SuppliersPage(),
        ),
      ),
    );

    await tester.pump();

    // 驗證錯誤訊息顯示
    expect(find.text('測試錯誤訊息'), findsOneWidget);
  });
}

class MockPbService extends Mock implements PbService {}

/// 模擬的 SuppliersNotifier
class MockSuppliersNotifier extends SuppliersNotifier {
  MockSuppliersNotifier(PbService pbService, SuppliersState initialState)
      : super(pbService) {
    state = initialState;
  }

  @override
  Future<void> loadSuppliers({bool refresh = false}) async {
    // 立即完成
    return Future.value();
  }

  @override
  Future<void> searchSuppliers(String query) async {
    // 立即完成
    return Future.value();
  }

  @override
  Future<void> filterByStatus(SupplierStatus? status) async {
    // 立即完成
    return Future.value();
  }

  @override
  Future<void> loadMore() async {
    // 立即完成
    return Future.value();
  }

  @override
  Future<void> updateSupplierStatus(
      String supplierId, SupplierStatus status) async {
    // 立即完成
    return Future.value();
  }
}
