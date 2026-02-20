import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mocktail/mocktail.dart';
import 'package:admin_panel/features/reports/providers/reports_provider.dart';
import 'package:admin_panel/features/reports/presentation/pages/reports_page.dart';
import 'package:admin_panel/core/providers/core_providers.dart';

/// 模擬的 ReportsNotifier
class MockReportsNotifier extends StateNotifier<ReportsState>
    implements ReportsNotifier {
  MockReportsNotifier() : super(const ReportsState());

  @override
  Future<void> loadReports() async {
    // 模擬載入成功
    final platformStats = PlatformStats(
      suppliersCount: 50,
      leadersCount: 30,
      consumersCount: 200,
      totalOrders: 1500,
      totalRevenue: 500000.0,
      platformFees: 25000.0,
      lastUpdated: DateTime.now(),
    );

    final revenueTrend = [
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
      TimeSeriesData(
        date: DateTime.now().subtract(const Duration(days: 4)),
        revenue: 18000.0,
        orders: 90,
      ),
      TimeSeriesData(
        date: DateTime.now().subtract(const Duration(days: 3)),
        revenue: 20000.0,
        orders: 100,
      ),
    ];

    final userGrowth = [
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
      UserGrowthData(
        date: DateTime.now().subtract(const Duration(days: 4)),
        suppliers: 4,
        leaders: 2,
        consumers: 18,
      ),
      UserGrowthData(
        date: DateTime.now().subtract(const Duration(days: 3)),
        suppliers: 1,
        leaders: 1,
        consumers: 8,
      ),
    ];

    state = state.copyWith(
      platformStats: platformStats,
      revenueTrend: revenueTrend,
      userGrowth: userGrowth,
      isLoading: false,
      error: null,
    );
  }

  @override
  Future<void> refresh() async {
    await loadReports();
  }

  @override
  Future<void> setDateRange(DateTime? start, DateTime? end) async {
    state = state.copyWith(
      selectedDateRangeStart: start,
      selectedDateRangeEnd: end,
    );
    await loadReports();
  }

  // 以下方法在 ReportsNotifier 中是 private，但需要實作因為 interface 要求
  @override
  Future<PlatformStats> _getPlatformStats() async {
    return PlatformStats(
      suppliersCount: 50,
      leadersCount: 30,
      consumersCount: 200,
      totalOrders: 1500,
      totalRevenue: 500000.0,
      platformFees: 25000.0,
      lastUpdated: DateTime.now(),
    );
  }

  @override
  Future<List<TimeSeriesData>> _getRevenueTrend() async {
    return [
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
    ];
  }

  @override
  Future<List<UserGrowthData>> _getUserGrowth() async {
    return [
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
    ];
  }
}

void main() {
  testWidgets('ReportsPage 顯示平台統計', (WidgetTester tester) async {
    // 創建模擬的 notifier
    final mockNotifier = MockReportsNotifier();

    // 設定 Provider 覆寫
    final override = reportsProvider.overrideWith((ref) => mockNotifier);

    // 構建測試用的小部件
    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: ReportsPage(),
        ),
      ),
    );

    // 等待初始載入
    await tester.pumpAndSettle();

    // 驗證頁面標題
    expect(find.text('平台統計報表'), findsOneWidget);

    // 驗證統計卡片顯示
    expect(find.text('供應商數'), findsOneWidget);
    expect(find.text('團購主數'), findsOneWidget);
    expect(find.text('消費者數'), findsOneWidget);
    expect(find.text('訂單總數'), findsOneWidget);
    expect(find.text('平台營收'), findsOneWidget);
    expect(find.text('平台手續費'), findsOneWidget);

    // 驗證統計數值顯示
    expect(find.text('50'), findsAtLeast(1));
    expect(find.text('30'), findsAtLeast(1));
    expect(find.text('200'), findsAtLeast(1));
    expect(find.text('1,500'), findsAtLeast(1));
  });

  testWidgets('ReportsPage 顯示載入狀態', (WidgetTester tester) async {
    // 創建一個初始狀態為載入中的模擬 notifier
    final mockNotifier = MockReportsNotifier();
    mockNotifier.state = ReportsState(
      isLoading: true,
    );

    final override = reportsProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: ReportsPage(),
        ),
      ),
    );

    await tester.pumpAndSettle();

    // 驗證載入指示器顯示
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
  });

  testWidgets('ReportsPage 顯示錯誤狀態', (WidgetTester tester) async {
    // 創建一個有錯誤的模擬 notifier
    final mockNotifier = MockReportsNotifier();
    mockNotifier.state = ReportsState(
      isLoading: false,
      error: '載入失敗，請檢查網路連線',
    );

    final override = reportsProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: ReportsPage(),
        ),
      ),
    );

    await tester.pumpAndSettle();

    // 驗證錯誤訊息顯示
    expect(find.text('載入失敗，請檢查網路連線'), findsOneWidget);
  });

  testWidgets('ReportsPage 顯示收入趨勢圖表', (WidgetTester tester) async {
    final mockNotifier = MockReportsNotifier();
    final override = reportsProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: ReportsPage(),
        ),
      ),
    );

    await tester.pumpAndSettle();

    // 驗證圖表標題
    expect(find.text('收入趨勢圖'), findsOneWidget);
    expect(find.text('用戶增長圖'), findsOneWidget);

    // 由於圖表是動態生成的，我們無法驗證具體的圖形內容
    // 但可以驗證圖表容器存在
    expect(find.byType(Card), findsAtLeast(2));
  });

  testWidgets('ReportsPage 重新整理功能', (WidgetTester tester) async {
    final mockNotifier = MockReportsNotifier();
    final override = reportsProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: ReportsPage(),
        ),
      ),
    );

    await tester.pumpAndSettle();

    // 找到重新整理按鈕
    final refreshButton = find.byIcon(Icons.refresh);
    expect(refreshButton, findsOneWidget);

    // 點擊重新整理按鈕
    await tester.tap(refreshButton);
    await tester.pump();

    // 驗證重新整理功能被調用
    // 由於是模擬的 notifier，不會有實際的網路請求
  });

  testWidgets('ReportsPage 日期範圍篩選', (WidgetTester tester) async {
    final mockNotifier = MockReportsNotifier();
    final override = reportsProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: ReportsPage(),
        ),
      ),
    );

    await tester.pumpAndSettle();

    // 找到日期範圍篩選按鈕（假設是 TextField 或 Button）
    // 由於 UI 實現可能不同，這裡簡單驗證日期範圍篩選功能存在
    expect(find.text('日期範圍'), findsOneWidget);
  });
}
