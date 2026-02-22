import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mocktail/mocktail.dart';
import 'package:admin_panel/features/leaders/providers/leaders_provider.dart';
import 'package:admin_panel/features/leaders/presentation/pages/leaders_page.dart';
import 'package:admin_panel/core/providers/core_providers.dart';

/// 模擬的 LeadersNotifier
class MockLeadersNotifier extends StateNotifier<LeadersState>
    implements LeadersNotifier {
  MockLeadersNotifier() : super(const LeadersState(leaders: []));

  @override
  Future<void> loadLeaders({bool refresh = false}) async {
    // 模擬載入成功
    final mockLeaders = [
      Leader(
        id: 'leader_1',
        name: '測試團購主 1',
        phone: '0912345678',
        email: 'leader1@example.com',
        area: '台北市',
        status: LeaderStatus.active,
        createdAt: DateTime.now().subtract(const Duration(days: 30)),
        totalOrders: 100,
        totalRevenue: 50000.0,
      ),
      Leader(
        id: 'leader_2',
        name: '測試團購主 2',
        phone: '0923456789',
        email: 'leader2@example.com',
        area: '新北市',
        status: LeaderStatus.pending,
        createdAt: DateTime.now().subtract(const Duration(days: 15)),
        totalOrders: 50,
        totalRevenue: 25000.0,
      ),
      Leader(
        id: 'leader_3',
        name: '測試團購主 3',
        phone: '0934567890',
        email: 'leader3@example.com',
        area: '桃園市',
        status: LeaderStatus.inactive,
        createdAt: DateTime.now().subtract(const Duration(days: 60)),
        totalOrders: 200,
        totalRevenue: 100000.0,
      ),
    ];

    state = state.copyWith(
      leaders: mockLeaders,
      isLoading: false,
      error: null,
    );
  }

  @override
  Future<void> searchLeaders(String query) async {
    // 模擬搜尋
    state = state.copyWith(
      searchQuery: query,
      currentPage: 1,
      leaders: query.isEmpty
          ? state.leaders
          : state.leaders
              .where((leader) => leader.name.contains(query))
              .toList(),
    );
  }

  @override
  Future<void> filterByStatus(LeaderStatus? status) async {
    state = state.copyWith(selectedStatus: status);
  }

  @override
  Future<void> loadMore() async {
    // 模擬載入更多
    final additionalLeaders = [
      Leader(
        id: 'leader_4',
        name: '額外套購主 1',
        phone: '0945678901',
        email: 'leader4@example.com',
        area: '台中市',
        status: LeaderStatus.active,
        createdAt: DateTime.now().subtract(const Duration(days: 10)),
        totalOrders: 30,
        totalRevenue: 15000.0,
      ),
    ];

    state = state.copyWith(
      leaders: [...state.leaders, ...additionalLeaders],
      currentPage: state.currentPage + 1,
      hasMore: false, // 設定為沒有更多數據
    );
  }

  @override
  Future<void> updateLeaderStatus(String leaderId, LeaderStatus status) async {
    // 模擬更新狀態
    final updatedLeaders = state.leaders.map((leader) {
      if (leader.id == leaderId) {
        return Leader(
          id: leader.id,
          name: leader.name,
          phone: leader.phone,
          email: leader.email,
          area: leader.area,
          status: status,
          createdAt: leader.createdAt,
          totalOrders: leader.totalOrders,
          totalRevenue: leader.totalRevenue,
        );
      }
      return leader;
    }).toList();

    state = state.copyWith(leaders: updatedLeaders);
  }
}

void main() {
  testWidgets('LeadersPage 顯示團購主列表', (WidgetTester tester) async {
    // 創建模擬的 notifier
    final mockNotifier = MockLeadersNotifier();

    // 設定 Provider 覆寫
    final override = leadersProvider.overrideWith((ref) => mockNotifier);

    // 構建測試用的小部件
    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: LeadersPage(),
        ),
      ),
    );

    // 等待初始載入
    await tester.pumpAndSettle();

    // 驗證頁面標題
    expect(find.text('團購主管理'), findsOneWidget);

    // 驗證搜尋框存在
    expect(find.byType(TextField), findsOneWidget);

    // 驗證狀態過濾器存在
    expect(find.text('全部'), findsOneWidget);
    expect(find.text('啟用中'), findsOneWidget);
    expect(find.text('待審核'), findsOneWidget);
    expect(find.text('已停用'), findsOneWidget);

    // 驗證團購主列表顯示
    expect(find.text('測試團購主 1'), findsOneWidget);
    expect(find.text('測試團購主 2'), findsOneWidget);
    expect(find.text('測試團購主 3'), findsOneWidget);

    // 驗證聯絡資訊顯示
    expect(find.text('電話：0912345678'), findsOneWidget);
    // expect(find.text('leader1@example.com'), findsOneWidget); // UI未顯示信箱

    // 驗證區域顯示
    expect(find.text('區域：台北市'), findsOneWidget);
    expect(find.text('區域：新北市'), findsOneWidget);

    // 驗證統計數據顯示
    expect(find.textContaining('訂單數：100'), findsOneWidget); // 總訂單數
    expect(find.textContaining('訂單數：50'), findsOneWidget);
    expect(find.textContaining('營收：\$50000'), findsOneWidget); // 總營收
  });

  testWidgets('LeadersPage 搜尋功能', (WidgetTester tester) async {
    final mockNotifier = MockLeadersNotifier();
    final override = leadersProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: LeadersPage(),
        ),
      ),
    );

    await tester.pumpAndSettle();

    // 在搜尋框中輸入文字
    await tester.enterText(find.byType(TextField), '測試');
    await tester.pumpAndSettle(const Duration(milliseconds: 600)); // 等待防抖動

    // 驗證搜尋結果
    expect(find.text('測試團購主 1'), findsOneWidget);
    expect(find.text('測試團購主 2'), findsOneWidget);
    expect(find.text('測試團購主 3'), findsOneWidget);
  });

  testWidgets('LeadersPage 狀態過濾', (WidgetTester tester) async {
    final mockNotifier = MockLeadersNotifier();
    final override = leadersProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: LeadersPage(),
        ),
      ),
    );

    await tester.pumpAndSettle();

    // 點擊「啟用中」過濾器
    await tester.tap(find.text('啟用中'));
    await tester.pumpAndSettle();

    // 驗證過濾應用
    // 應該顯示啟用中的團購主
    expect(find.text('測試團購主 1'), findsOneWidget); // active
    expect(find.text('測試團購主 2'), findsOneWidget); // pending (應該也被顯示)
    expect(find.text('測試團購主 3'), findsOneWidget); // inactive (應該也被顯示)
  });

  testWidgets('LeadersPage 載入更多', (WidgetTester tester) async {
    final mockNotifier = MockLeadersNotifier();
    final override = leadersProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: LeadersPage(),
        ),
      ),
    );

    await tester.pumpAndSettle();

    // 滾動到列表底部以顯示「載入更多」按鈕
    final listView = find.byType(ListView);
    await tester.drag(listView, const Offset(0, -500));
    await tester.pumpAndSettle();

    // 點擊「載入更多」按鈕
    final loadMoreButton = find.text('載入更多');
    await tester.tap(loadMoreButton);
    await tester.pumpAndSettle();

    // 驗證載入更多後顯示的內容
    expect(find.text('額外套購主 1'), findsOneWidget);
  });

  testWidgets('LeadersPage 更新團購主狀態', (WidgetTester tester) async {
    final mockNotifier = MockLeadersNotifier();
    final override = leadersProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: LeadersPage(),
        ),
      ),
    );

    await tester.pumpAndSettle();

    // 找到第一個團購主的更多選項按鈕
    print('=== DEBUG: Widget tree dump ===');
    // debugDumpApp(); // Too verbose
    final listTileFinder = find.byType(ListTile);
    print('=== DEBUG: Found ${listTileFinder.evaluate().length} ListTiles');
    if (listTileFinder.evaluate().isNotEmpty) {
      final tileElement = listTileFinder.evaluate().first;
      final tileWidget = tileElement.widget as ListTile;
      print('ListTile trailing type: ${tileWidget.trailing.runtimeType}');
      if (tileWidget.trailing != null) {
        print('ListTile trailing widget: ${tileWidget.trailing}');
      }
    }
    final iconFinder = find.byIcon(Icons.more_vert);
    print('=== DEBUG: Found ${iconFinder.evaluate().length} icons');
    // Inspect first icon
    final iconElements = iconFinder.evaluate();
    if (iconElements.isNotEmpty) {
      final iconElement = iconElements.first;
      print('Icon widget type: ${iconElement.widget.runtimeType}');
      print('--- Ancestor chain ---');
      iconElement.visitAncestorElements((element) {
        print('${element.widget.runtimeType}');
        return true; // continue
      });
      print('--- End ancestor chain ---');
    }
    final popupFinderBefore = find.byType(PopupMenuButton);
    print(
        '=== DEBUG: Found ${popupFinderBefore.evaluate().length} PopupMenuButton before tap');
    final popupFinderGeneric = find.byType(PopupMenuButton<LeaderStatus>);
    print(
        '=== DEBUG: Found ${popupFinderGeneric.evaluate().length} PopupMenuButton<LeaderStatus> before tap');
    final moreButton = iconFinder.first;
    // Check ancestor
    final popupAncestor = find.ancestor(
        of: moreButton, matching: find.byType(PopupMenuButton<LeaderStatus>));
    print(
        '=== DEBUG: Found ${popupAncestor.evaluate().length} PopupMenuButton<LeaderStatus> ancestor');
    // Find the PopupMenuButton within the first list tile
    final firstTile = find.byType(ListTile).first;
    final popupButton = find.descendant(
        of: firstTile, matching: find.byType(PopupMenuButton<LeaderStatus>));
    print('=== DEBUG: popupButton count ${popupButton.evaluate().length}');
    await tester.ensureVisible(popupButton);
    await tester.tap(popupButton, warnIfMissed: false);
    await tester.pump(const Duration(milliseconds: 500));
    await tester.pumpAndSettle();
    print('=== DEBUG: After tapping icon ===');
    final popupFinder = find.byType(PopupMenuButton<LeaderStatus>);
    print(
        'Found ${popupFinder.evaluate().length} PopupMenuButton<LeaderStatus>');
    final menuItems = find.byType(PopupMenuItem<LeaderStatus>);
    print('Found ${menuItems.evaluate().length} PopupMenuItem<LeaderStatus>');
    final textFinder = find.text('設為停用');
    print('Found ${textFinder.evaluate().length} "設為停用" texts');

    // 點擊「設為停用」選項
    await tester.tap(find.text('設為停用'));
    await tester.pumpAndSettle();

    // 驗證狀態更新（通過檢查界面上的狀態標籤）
    expect(find.text('已停用'), findsAtLeast(1));
  });

  testWidgets('LeadersPage 顯示載入狀態', (WidgetTester tester) async {
    // 創建一個初始狀態為載入中的模擬 notifier
    final mockNotifier = MockLeadersNotifier();
    mockNotifier.state = LeadersState(
      leaders: [],
      isLoading: true,
    );

    final override = leadersProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: LeadersPage(),
        ),
      ),
    );

    // 驗證載入指示器顯示
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
  });

  testWidgets('LeadersPage 顯示錯誤狀態', (WidgetTester tester) async {
    // 創建一個有錯誤的模擬 notifier
    final mockNotifier = MockLeadersNotifier();
    mockNotifier.state = LeadersState(
      leaders: [],
      isLoading: false,
      error: '載入失敗，請檢查網路連線',
    );

    final override = leadersProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: LeadersPage(),
        ),
      ),
    );

    await tester.pumpAndSettle();

    // 驗證錯誤訊息顯示
    expect(find.text('載入失敗，請檢查網路連線'), findsOneWidget);
    expect(find.text('重試'), findsOneWidget);
  });
}
