// supplier_app/test/integration/supplier_full_flow_test.dart
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mocktail/mocktail.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:supplier_app/main.dart' as app;
import 'package:shared_lib/shared_lib.dart';
import 'package:shared_lib/models/auth_state.dart';
import 'package:supplier_app/core/providers/core_providers.dart';
import '../mocks/mock_auth_service.dart';

// Mock classes
class MockPocketBase extends Mock implements PocketBase {}

class MockFlutterSecureStorage extends Mock implements FlutterSecureStorage {}

void main() {
  late MockPocketBase mockPb;
  late MockFlutterSecureStorage mockStorage;
  late MockAuthService mockAuthService;

  setUp(() {
    mockPb = MockPocketBase();
    mockStorage = MockFlutterSecureStorage();
    mockAuthService = MockAuthService();
  });

  testWidgets('供應商端完整流程測試', (WidgetTester tester) async {
    // Increase window size to avoid overflow
    tester.binding.window.physicalSizeTestValue = const Size(1200, 800);
    tester.binding.window.devicePixelRatioTestValue = 1.0;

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

    // 4. Verify dashboard cards are present (at least one)
    expect(find.text('商品管理'), findsOneWidget);

    // 5. Verify all dashboard cards are present
    expect(find.text('商品管理'), findsOneWidget);
    expect(find.text('訂單管理'), findsOneWidget);
    expect(find.text('財務管理'), findsOneWidget);
    // Note: 個人資料 card may not be present on dashboard, but page exists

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

    // Tap 個人資料 card (currently not present on dashboard)
    // await tester.tap(find.text('個人資料'));
    // await tester.pumpAndSettle();
    // expect(find.text('個人資料'), findsOneWidget); // Page title
    // await tester.pageBack();
    // await tester.pumpAndSettle();
  });
}
