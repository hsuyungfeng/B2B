import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mocktail/mocktail.dart';
import 'package:admin_panel/features/leaders/providers/leaders_provider.dart';
import 'package:admin_panel/features/leaders/presentation/pages/leaders_page.dart';
import 'package:shared_lib/services/pb_service.dart';

/// 簡單的煙霧測試，只驗證頁面可以正常構建而不崩潰
void main() {
  testWidgets('LeadersPage 煙霧測試 - 頁面構建', (WidgetTester tester) async {
    // 創建一個簡單的模擬狀態
    final mockState = LeadersState(
      leaders: [
        Leader(
          id: 'leader_1',
          name: '測試團購主',
          phone: '0912345678',
          email: 'test@example.com',
          area: '台北市',
          status: LeaderStatus.active,
          createdAt: DateTime.now(),
          totalOrders: 100,
          totalRevenue: 50000.0,
        ),
      ],
      isLoading: false,
      error: null,
    );

    // 創建模擬的 notifier
    final mockPbService = MockPbService();
    final mockNotifier = MockLeadersNotifier(mockPbService, mockState);

    // 設定 Provider 覆寫
    final override = leadersProvider.overrideWith((ref) => mockNotifier);

    // 構建測試用的小部件
    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: const MaterialApp(
          home: LeadersPage(),
        ),
      ),
    );

    // 等待畫面穩定（不使用 pumpAndSettle 避免 timeout）
    await tester.pump();

    // 驗證頁面標題存在
    expect(find.text('團購主管理'), findsOneWidget);

    // 驗證至少有一個團購主顯示
    expect(find.text('測試團購主'), findsOneWidget);
  });

  testWidgets('LeadersPage 煙霧測試 - 載入狀態', (WidgetTester tester) async {
    // 載入中的狀態
    final loadingState = LeadersState(
      leaders: [],
      isLoading: true,
      error: null,
    );

    final mockPbService = MockPbService();
    final mockNotifier = MockLeadersNotifier(mockPbService, loadingState);
    final override = leadersProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: const MaterialApp(
          home: LeadersPage(),
        ),
      ),
    );

    await tester.pump();

    // 驗證載入指示器顯示
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
  });

  testWidgets('LeadersPage 煙霧測試 - 錯誤狀態', (WidgetTester tester) async {
    // 錯誤狀態
    final errorState = LeadersState(
      leaders: [],
      isLoading: false,
      error: '測試錯誤訊息',
    );

    final mockPbService = MockPbService();
    final mockNotifier = MockLeadersNotifier(mockPbService, errorState);
    final override = leadersProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: const MaterialApp(
          home: LeadersPage(),
        ),
      ),
    );

    await tester.pump();

    // 驗證錯誤訊息顯示
    expect(find.text('測試錯誤訊息'), findsOneWidget);
  });
}

class MockPbService extends Mock implements PbService {}

/// 模擬的 LeadersNotifier
class MockLeadersNotifier extends LeadersNotifier {
  MockLeadersNotifier(PbService pbService, LeadersState initialState)
      : super(pbService) {
    state = initialState;
  }

  @override
  Future<void> loadLeaders({bool refresh = false}) async {
    // 立即完成
    return Future.value();
  }

  @override
  Future<void> searchLeaders(String query) async {
    // 立即完成
    return Future.value();
  }

  @override
  Future<void> filterByStatus(LeaderStatus? status) async {
    // 立即完成
    return Future.value();
  }

  @override
  Future<void> loadMore() async {
    // 立即完成
    return Future.value();
  }

  @override
  Future<void> updateLeaderStatus(String leaderId, LeaderStatus status) async {
    // 立即完成
    return Future.value();
  }
}
