// supplier_app/test/integration/supplier_full_flow_test.dart
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mocktail/mocktail.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:supplier_app/main.dart' as app;
import 'package:shared_lib/shared_lib.dart';
import 'package:supplier_app/core/providers/core_providers.dart';
import '../mocks/mock_auth_service.dart';

// Mock classes
class MockPocketBase extends Mock implements PocketBase {}

class MockRecordService extends Mock implements RecordService {}

class MockFlutterSecureStorage extends Mock implements FlutterSecureStorage {}

void main() {
  late MockPocketBase mockPb;
  late MockFlutterSecureStorage mockStorage;
  late MockAuthService mockAuthService;

  setUp(() {
    mockPb = MockPocketBase();
    mockStorage = MockFlutterSecureStorage();
    mockAuthService = MockAuthService();

    // Mock PocketBase collection behavior to avoid runtime errors
    final mockRecordService = MockRecordService();
    when(() => mockPb.collection(any())).thenReturn(mockRecordService);

    // Mock getOne to return the mock auth service's current user
    final mockRecord = mockAuthService.currentUser as MockRecordModel;
    when(() => mockRecordService.getOne(any()))
        .thenAnswer((_) async => mockRecord);

    // Mock getList for collections like b2b_products to return empty list
    when(() => mockRecordService.getList(
          page: any(named: 'page'),
          perPage: any(named: 'perPage'),
          filter: any(named: 'filter'),
          sort: any(named: 'sort'),
          expand: any(named: 'expand'),
          fields: any(named: 'fields'),
        )).thenAnswer((_) async => ResultList<RecordModel>(
          page: 1,
          perPage: 50,
          totalItems: 0,
          totalPages: 0,
          items: [],
        ));
    // Mock getFullList similarly
    when(() => mockRecordService.getFullList(
          filter: any(named: 'filter'),
          sort: any(named: 'sort'),
          expand: any(named: 'expand'),
          fields: any(named: 'fields'),
        )).thenAnswer((_) async => []);
  });

  testWidgets('供應商端完整流程測試', (WidgetTester tester) async {
    // Increase window size to avoid overflow
    final originalSize = tester.view.physicalSize;
    final originalRatio = tester.view.devicePixelRatio;
    tester.view.physicalSize = const Size(1200, 1200);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() {
      tester.view.physicalSize = originalSize;
      tester.view.devicePixelRatio = originalRatio;
    });

    // Mock record behavior is now handled by MockAuthService internally

    // Mock auth service behavior is now provided by MockAuthService class

    // Override providers
    final overrideProviders = [
      pocketBaseProvider.overrideWithValue(mockPb),
      secureStorageProvider.overrideWithValue(mockStorage),
      authServiceProvider.overrideWithValue(mockAuthService),
    ];

    // Build app with overrides
    await tester.pumpWidget(
      ProviderScope(
        overrides: overrideProviders,
        child: const app.SupplierApp(),
      ),
    );

    // Wait for initial load
    await tester.pumpAndSettle();

    // 1. Verify login page is shown initially
    expect(find.text('供應商登入'), findsOneWidget);

    // 2. Enter credentials and tap login button
    final emailFields = find.byType(TextFormField).at(0);
    final passwordFields = find.byType(TextFormField).at(1);
    await tester.enterText(emailFields, 'test@example.com');
    await tester.enterText(passwordFields, 'password123');
    await tester.tap(find.text('登入'));
    await tester.pumpAndSettle();

    // 3. Verify dashboard appears after login
    expect(find.text('供應商儀表板'), findsOneWidget);
    expect(find.text('歡迎, 測試供應商'), findsOneWidget);

    // 4. Verify all dashboard cards are present
    expect(find.text('商品管理'), findsOneWidget);
    expect(find.text('訂單管理'), findsOneWidget);
    expect(find.text('財務管理'), findsOneWidget);
    expect(find.text('個人資料'), findsOneWidget);

    // 6. Navigate to each page and verify page titles
    // Tap 商品管理 card
    await tester.tap(find.text('商品管理'));
    await tester.pumpAndSettle();
    expect(find.text('商品管理'), findsOneWidget); // Page title
    // Go back to dashboard
    await tester.pageBack();
    await tester.pumpAndSettle();

    // Tap 訂單管理 card
    await tester.tap(find.text('訂單管理'));
    await tester.pumpAndSettle();
    expect(find.text('訂單管理'), findsOneWidget); // Page title
    await tester.pageBack();
    await tester.pumpAndSettle();

    // Tap 財務管理 card
    await tester.tap(find.text('財務管理'));
    await tester.pumpAndSettle();
    expect(find.text('財務管理'), findsOneWidget); // Page title
    await tester.pageBack();
    await tester.pumpAndSettle();

    // Tap 個人資料 card

    await tester.tap(find.text('個人資料'));
    await tester.pumpAndSettle();
    expect(find.text('個人資料'), findsOneWidget); // Page title
    await tester.pageBack();
    await tester.pumpAndSettle();
  });
}
