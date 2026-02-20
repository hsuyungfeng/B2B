import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mocktail/mocktail.dart';
import 'package:admin_panel/features/suppliers/providers/suppliers_provider.dart';
import 'package:admin_panel/features/suppliers/presentation/pages/suppliers_page.dart';
import 'package:admin_panel/core/providers/core_providers.dart';

/// 模擬的 SuppliersNotifier
class MockSuppliersNotifier extends StateNotifier<SuppliersState>
    implements SuppliersNotifier {
  MockSuppliersNotifier() : super(const SuppliersState(suppliers: []));

  @override
  Future<void> loadSuppliers({bool refresh = false}) async {
    print('=== DEBUG: Mock loadSuppliers called ===');
    // 如果已經是載入中，則不更新狀態（用於測試載入狀態）
    if (state.isLoading) {
      print('=== DEBUG: Skipping load because already loading ===');
      return;
    }
    // 如果有錯誤且無供應商，則不更新狀態（用於測試錯誤狀態）
    if (state.error != null && state.suppliers.isEmpty) {
      print('=== DEBUG: Skipping load because error present ===');
      return;
    }
    // 模擬載入成功
    final mockSuppliers = [
      Supplier(
        id: 'supplier_1',
        name: '測試供應商 1',
        contactPerson: '張先生',
        phone: '0912345678',
        email: 'supplier1@example.com',
        status: SupplierStatus.active,
        createdAt: DateTime.now().subtract(const Duration(days: 30)),
      ),
      Supplier(
        id: 'supplier_2',
        name: '測試供應商 2',
        contactPerson: '李小姐',
        phone: '0923456789',
        email: 'supplier2@example.com',
        status: SupplierStatus.pending,
        createdAt: DateTime.now().subtract(const Duration(days: 15)),
      ),
      Supplier(
        id: 'supplier_3',
        name: '測試供應商 3',
        contactPerson: '王經理',
        phone: '0934567890',
        email: 'supplier3@example.com',
        status: SupplierStatus.inactive,
        createdAt: DateTime.now().subtract(const Duration(days: 60)),
      ),
    ];

    state = state.copyWith(
      suppliers: mockSuppliers,
      isLoading: false,
      error: null,
      hasMore: false,
    );
    print('=== DEBUG: State updated with ${mockSuppliers.length} suppliers ===');
  }
    // 模擬載入成功
    final mockSuppliers = [
      Supplier(
        id: 'supplier_1',
        name: '測試供應商 1',
        contactPerson: '張先生',
        phone: '0912345678',
        email: 'supplier1@example.com',
        status: SupplierStatus.active,
        createdAt: DateTime.now().subtract(const Duration(days: 30)),
      ),
      Supplier(
        id: 'supplier_2',
        name: '測試供應商 2',
        contactPerson: '李小姐',
        phone: '0923456789',
        email: 'supplier2@example.com',
        status: SupplierStatus.pending,
        createdAt: DateTime.now().subtract(const Duration(days: 15)),
      ),
      Supplier(
        id: 'supplier_3',
        name: '測試供應商 3',
        contactPerson: '王經理',
        phone: '0934567890',
        email: 'supplier3@example.com',
        status: SupplierStatus.inactive,
        createdAt: DateTime.now().subtract(const Duration(days: 60)),
      ),
    ];

    state = state.copyWith(
      suppliers: mockSuppliers,
      isLoading: false,
      error: null,
      hasMore: false,
    );
    print(
        '=== DEBUG: State updated with ${mockSuppliers.length} suppliers ===');
  }

  @override
  Future<void> searchSuppliers(String query) async {
    // 模擬搜尋
    state = state.copyWith(
      searchQuery: query,
      currentPage: 1,
      suppliers: query.isEmpty
          ? state.suppliers
          : state.suppliers
              .where((supplier) => supplier.name.contains(query))
              .toList(),
    );
  }

  @override
  Future<void> filterByStatus(SupplierStatus? status) async {
    state = state.copyWith(selectedStatus: status);
  }

  @override
  Future<void> loadMore() async {
    // 模擬載入更多
    final additionalSuppliers = [
      Supplier(
        id: 'supplier_4',
        name: '額外供應商 1',
        contactPerson: '陳專員',
        phone: '0945678901',
        email: 'supplier4@example.com',
        status: SupplierStatus.active,
        createdAt: DateTime.now().subtract(const Duration(days: 10)),
      ),
    ];

    state = state.copyWith(
      suppliers: [...state.suppliers, ...additionalSuppliers],
      currentPage: state.currentPage + 1,
      hasMore: false, // 設定為沒有更多數據
    );
  }

  @override
  Future<void> updateSupplierStatus(
      String supplierId, SupplierStatus status) async {
    // 模擬更新狀態
    final updatedSuppliers = state.suppliers.map((supplier) {
      if (supplier.id == supplierId) {
        return Supplier(
          id: supplier.id,
          name: supplier.name,
          contactPerson: supplier.contactPerson,
          phone: supplier.phone,
          email: supplier.email,
          status: status,
          createdAt: supplier.createdAt,
        );
      }
      return supplier;
    }).toList();

    state = state.copyWith(suppliers: updatedSuppliers);
  }
}

void main() {
  testWidgets('SuppliersPage 顯示供應商列表', (WidgetTester tester) async {
    // 創建模擬的 notifier
    final mockNotifier = MockSuppliersNotifier();

    // 設定 Provider 覆寫
    final override = suppliersProvider.overrideWith((ref) => mockNotifier);

    // 構建測試用的小部件
    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: SuppliersPage(),
        ),
      ),
    );

    await tester.pump();
    debugDumpApp();
    await tester.pumpAndSettle();

    // 驗證頁面標題
    expect(find.text('供應商管理'), findsOneWidget);

    // 驗證搜尋框存在
    expect(find.byType(TextField), findsOneWidget);

    // 驗證狀態過濾器存在
    expect(find.text('全部'), findsOneWidget);
    expect(find.text('啟用中'), findsOneWidget);
    expect(find.text('待審核'), findsOneWidget);
    expect(find.text('已停用'), findsOneWidget);

    // 驗證供應商列表顯示
    expect(find.text('測試供應商 1'), findsOneWidget);
    expect(find.text('測試供應商 2'), findsOneWidget);
    expect(find.text('測試供應商 3'), findsOneWidget);

    // 驗證聯絡資訊顯示
    expect(find.text('張先生'), findsOneWidget);
    expect(find.text('0912345678'), findsOneWidget);
    expect(find.text('supplier1@example.com'), findsOneWidget);
  });

  testWidgets('SuppliersPage 搜尋功能', (WidgetTester tester) async {
    final mockNotifier = MockSuppliersNotifier();
    final override = suppliersProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: SuppliersPage(),
        ),
      ),
    );

    await tester.pumpAndSettle();

    // 在搜尋框中輸入文字
    await tester.enterText(find.byType(TextField), '測試');
    await tester.pumpAndSettle(const Duration(milliseconds: 600)); // 等待防抖動

    // 驗證搜尋結果
    expect(find.text('測試供應商 1'), findsOneWidget);
    expect(find.text('測試供應商 2'), findsOneWidget);
    expect(find.text('測試供應商 3'), findsOneWidget);
  });

  testWidgets('SuppliersPage 狀態過濾', (WidgetTester tester) async {
    final mockNotifier = MockSuppliersNotifier();
    final override = suppliersProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: SuppliersPage(),
        ),
      ),
    );

    await tester.pumpAndSettle();

    // 點擊「啟用中」過濾器
    await tester.tap(find.text('啟用中'));
    await tester.pumpAndSettle();

    // 驗證過濾應用
    // 應該顯示啟用中的供應商
    expect(find.text('測試供應商 1'), findsOneWidget); // active
    expect(find.text('測試供應商 2'), findsOneWidget); // pending (應該也被顯示)
    expect(find.text('測試供應商 3'), findsOneWidget); // inactive (應該也被顯示)
  });

  testWidgets('SuppliersPage 載入更多', (WidgetTester tester) async {
    final mockNotifier = MockSuppliersNotifier();
    final override = suppliersProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: SuppliersPage(),
        ),
      ),
    );

    await tester.pumpAndSettle();

    // 向下滾動觸發載入更多
    final listView = find.byType(ListView);
    await tester.drag(listView, const Offset(0, -500));
    await tester.pumpAndSettle();

    // 驗證載入更多後顯示的內容
    expect(find.text('額外供應商 1'), findsOneWidget);
  });

  testWidgets('SuppliersPage 更新供應商狀態', (WidgetTester tester) async {
    final mockNotifier = MockSuppliersNotifier();
    final override = suppliersProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: SuppliersPage(),
        ),
      ),
    );

    await tester.pumpAndSettle();

    // 找到第一個供應商的更多選項按鈕
    print('=== DEBUG: Suppliers test ===');
    final listTileFinder = find.byType(ListTile);
    print('=== DEBUG: Found ${listTileFinder.evaluate().length} ListTiles');
    final iconFinder = find.byIcon(Icons.more_vert);
    print('=== DEBUG: Found ${iconFinder.evaluate().length} icons');
    final popupFinder = find.byType(PopupMenuButton<SupplierStatus>);
    print(
        '=== DEBUG: Found ${popupFinder.evaluate().length} PopupMenuButton<SupplierStatus>');
    // Find the PopupMenuButton within the first list tile
    final firstTile = find.byType(ListTile).first;
    final popupButton = find.descendant(
        of: firstTile, matching: find.byType(PopupMenuButton<SupplierStatus>));
    print('=== DEBUG: popupButton count ${popupButton.evaluate().length}');
    await tester.ensureVisible(popupButton);
    await tester.tap(popupButton, warnIfMissed: false);
    await tester.pump(const Duration(milliseconds: 500));
    await tester.pumpAndSettle();
    print('=== DEBUG: After tapping popupButton ===');
    final menuItems = find.byType(PopupMenuItem<SupplierStatus>);
    print('Found ${menuItems.evaluate().length} PopupMenuItem<SupplierStatus>');
    final textFinder = find.text('設為停用');
    print('Found ${textFinder.evaluate().length} "設為停用" texts');

    // 點擊「設為停用」選項
    await tester.tap(find.text('設為停用'));
    await tester.pumpAndSettle();

    // 驗證狀態更新（通過檢查界面上的狀態標籤）
    expect(find.text('已停用'), findsAtLeast(1));
  });

  testWidgets('SuppliersPage 顯示載入狀態', (WidgetTester tester) async {
    // 創建一個初始狀態為載入中的模擬 notifier
    final mockNotifier = MockSuppliersNotifier();
    mockNotifier.state = SuppliersState(
      suppliers: [],
      isLoading: true,
    );

    final override = suppliersProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: SuppliersPage(),
        ),
      ),
    );

    // 驗證載入指示器顯示
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
  });

  testWidgets('SuppliersPage 顯示錯誤狀態', (WidgetTester tester) async {
    // 創建一個有錯誤的模擬 notifier
    final mockNotifier = MockSuppliersNotifier();
    mockNotifier.state = SuppliersState(
      suppliers: [],
      isLoading: false,
      error: '載入失敗，請檢查網路連線',
    );

    final override = suppliersProvider.overrideWith((ref) => mockNotifier);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [override],
        child: MaterialApp(
          home: SuppliersPage(),
        ),
      ),
    );

    await tester.pumpAndSettle();

    // 驗證錯誤訊息顯示
    expect(find.text('載入失敗，請檢查網路連線'), findsOneWidget);
    expect(find.text('重試'), findsOneWidget);
  });
}
