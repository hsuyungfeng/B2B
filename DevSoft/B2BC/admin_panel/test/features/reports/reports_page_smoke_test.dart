import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mocktail/mocktail.dart';
import 'package:admin_panel/features/reports/providers/reports_provider.dart';
import 'package:admin_panel/features/reports/presentation/pages/reports_page.dart';
import 'package:shared_lib/services/pb_service.dart';

/// 簡單的煙霧測試，只驗證頁面可以正常構建而不崩潰
void main() {
  testWidgets('ReportsPage 煙霧測試 - 頁面構建', (WidgetTester tester) async {
    // 創建一個簡單的模擬狀態
    final mockState = ReportsState(
      platformStats: PlatformStats(
        suppliersCount: 50,
        leadersCount: 30,
        consumersCount: 200,
        totalOrders: 1500,
        totalRevenue: 500000.0,
        platformFees: 25000.0,
        lastUpdated: DateTime.now(),
      ),
      revenueTrend: [
        TimeSeriesData(
          date: DateTime.now().subtract(const Duration(days: 7)),
          revenue: 10000.0,
          orders: 50,
        ),
        TimeSeriesData(
          date: DateTime.now().subtract(const Duration(days: 6)),
          revenue: 12000.0,
          orders: 60,
        ),
        TimeSeriesData(
          date: DateTime.now().subtract(const Duration(days: 5)),
          revenue: 15000.0,
          orders: 75,
        ),
      ],
      userGrowth: [
        UserGrowthData(
          date: DateTime.now().subtract(const Duration(days: 7)),
          suppliers: 5,
          leaders: 3,
          consumers: 20,
        ),
        UserGrowthData(
          date: DateTime.now().subtract(const Duration(days: 6)),
          suppliers: 2,
          leaders: 1,
          consumers: 10,
        ),
        UserGrowthData(
          date: DateTime.now().subtract(const Duration(days: 5)),
          suppliers: 3,
          leaders: 2,
          consumers: 15,
        ),
      ],
      isLoading: false,
      error: null,
    );

    // 創建模擬的 notifier
    final mockPbService = MockPbService();
    final mockNotifier = MockReportsNotifier(mockPbService, mockState);

    // 設定 Provider 覆寫
    final override = reportsProvider.overrideWith((ref) => mockNotifier);

    // 構建測試用的小部件
    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: const MaterialApp(
          home: ReportsPage(),
        ),
      ),
    );

    // 等待畫面穩定（不使用 pumpAndSettle 避免 timeout）
    await tester.pump();

    // 驗證頁面標題存在
    expect(find.text('平台統計報表'), findsOneWidget);

    // 驗證統計卡片顯示
    expect(find.text('供應商數'), findsOneWidget);
    expect(find.text('團購主數'), findsOneWidget);
    expect(find.text('消費者數'), findsOneWidget);
    expect(find.text('訂單總數'), findsOneWidget);
    expect(find.text('平台營收'), findsOneWidget);
    expect(find.text('平台手續費'), findsOneWidget);
  });

  testWidgets('ReportsPage 煙霧測試 - 載入狀態', (WidgetTester tester) async {
    // 載入中的狀態
    final loadingState = ReportsState(
      isLoading: true,
      error: null,
    );

    final mockPbService = MockPbService();
    final mockNotifier = MockReportsNotifier(mockPbService, loadingState);
    final override = reportsProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: const MaterialApp(
          home: ReportsPage(),
        ),
      ),
    );

    await tester.pump();

    // 驗證載入指示器顯示
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
  });

  testWidgets('ReportsPage 煙霧測試 - 錯誤狀態', (WidgetTester tester) async {
    // 錯誤狀態
    final errorState = ReportsState(
      isLoading: false,
      error: '測試錯誤訊息',
    );

    final mockPbService = MockPbService();
    final mockNotifier = MockReportsNotifier(mockPbService, errorState);
    final override = reportsProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: const MaterialApp(
          home: ReportsPage(),
        ),
      ),
    );

    await tester.pump();

    // 驗證錯誤訊息顯示
    expect(find.text('測試錯誤訊息'), findsOneWidget);
  });
}

class MockPbService extends Mock implements PbService {}

/// 模擬的 ReportsNotifier
class MockReportsNotifier extends ReportsNotifier {
  MockReportsNotifier(PbService pbService, ReportsState initialState)
      : super(pbService) {
    state = initialState;
  }

  @override
  Future<void> loadReports() async {
    // 立即完成
    return Future.value();
  }

  @override
  Future<void> refresh() async {
    // 立即完成
    return Future.value();
  }

  @override
  Future<void> setDateRange(DateTime? start, DateTime? end) async {
    // 立即完成
    return Future.value();
  }

  // 以下方法在 ReportsNotifier 中是 private，但需要實作因為 interface 要求
  @override
  Future<PlatformStats> _getPlatformStats() async {
    return PlatformStats(
      suppliersCount: 0,
      leadersCount: 0,
      consumersCount: 0,
      totalOrders: 0,
      totalRevenue: 0.0,
      platformFees: 0.0,
      lastUpdated: DateTime.now(),
    );
  }

  @override
  Future<List<TimeSeriesData>> _getRevenueTrend() async {
    return [];
  }

  @override
  Future<List<UserGrowthData>> _getUserGrowth() async {
    return [];
  }
}
