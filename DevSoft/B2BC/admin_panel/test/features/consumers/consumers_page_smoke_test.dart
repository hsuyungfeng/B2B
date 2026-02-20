import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart' hide Consumer;
import 'package:mocktail/mocktail.dart';
import 'package:admin_panel/features/consumers/providers/consumers_provider.dart';
import 'package:admin_panel/features/consumers/presentation/pages/consumers_page.dart';
import 'package:shared_lib/services/pb_service.dart';

/// 簡單的煙霧測試，只驗證頁面可以正常構建而不崩潰
void main() {
  testWidgets('ConsumersPage 煙霧測試 - 頁面構建', (WidgetTester tester) async {
    // 創建一個簡單的模擬狀態
    final mockState = ConsumersState(
      consumers: [
        Consumer(
          id: 'consumer_1',
          name: '測試消費者',
          phone: '0912345678',
          email: 'test@example.com',
          address: '台北市',
          status: ConsumerStatus.active,
          createdAt: DateTime.now(),
          totalOrders: 10,
          totalSpent: 5000.0,
        ),
      ],
      isLoading: false,
      error: null,
    );

    // 創建模擬的 notifier
    final mockPbService = MockPbService();
    final mockNotifier = MockConsumersNotifier(mockPbService, mockState);

    // 設定 Provider 覆寫
    final override = consumersProvider.overrideWith((ref) => mockNotifier);

    // 構建測試用的小部件
    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: const MaterialApp(
          home: ConsumersPage(),
        ),
      ),
    );

    // 等待畫面穩定（不使用 pumpAndSettle 避免 timeout）
    await tester.pump();

    // 驗證頁面標題存在
    expect(find.text('消費者管理'), findsOneWidget);

    // 驗證至少有一個消費者顯示
    expect(find.text('測試消費者'), findsOneWidget);
  });

  testWidgets('ConsumersPage 煙霧測試 - 載入狀態', (WidgetTester tester) async {
    // 載入中的狀態
    final loadingState = ConsumersState(
      consumers: [],
      isLoading: true,
      error: null,
    );

    final mockPbService = MockPbService();
    final mockNotifier = MockConsumersNotifier(mockPbService, loadingState);
    final override = consumersProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: const MaterialApp(
          home: ConsumersPage(),
        ),
      ),
    );

    await tester.pump();

    // 驗證載入指示器顯示
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
  });

  testWidgets('ConsumersPage 煙霧測試 - 錯誤狀態', (WidgetTester tester) async {
    // 錯誤狀態
    final errorState = ConsumersState(
      consumers: [],
      isLoading: false,
      error: '測試錯誤訊息',
    );

    final mockPbService = MockPbService();
    final mockNotifier = MockConsumersNotifier(mockPbService, errorState);
    final override = consumersProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: const MaterialApp(
          home: ConsumersPage(),
        ),
      ),
    );

    await tester.pump();

    // 驗證錯誤訊息顯示
    expect(find.text('測試錯誤訊息'), findsOneWidget);
  });
}

class MockPbService extends Mock implements PbService {}

/// 模擬的 ConsumersNotifier
class MockConsumersNotifier extends ConsumersNotifier {
  MockConsumersNotifier(PbService pbService, ConsumersState initialState)
      : super(pbService) {
    state = initialState;
  }

  @override
  Future<void> loadConsumers({bool refresh = false}) async {
    // 立即完成
    return Future.value();
  }

  @override
  Future<void> searchConsumers(String query) async {
    // 立即完成
    return Future.value();
  }

  @override
  Future<void> filterByStatus(ConsumerStatus? status) async {
    // 立即完成
    return Future.value();
  }

  @override
  Future<void> loadMore() async {
    // 立即完成
    return Future.value();
  }

  @override
  Future<void> updateConsumerStatus(
      String consumerId, ConsumerStatus status) async {
    // 立即完成
    return Future.value();
  }
}
