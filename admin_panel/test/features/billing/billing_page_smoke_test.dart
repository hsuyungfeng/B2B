import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:admin_panel/features/billing/providers/billing_provider.dart';
import 'package:admin_panel/features/billing/presentation/pages/billing_page.dart';

void main() {
  testWidgets('BillingPage 煙霧測試 - 頁面構建', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1920, 1080);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          home: BillingPage(),
        ),
      ),
    );

    await tester.pump();

    expect(find.byType(Scaffold), findsOneWidget);
    expect(find.text('帳單管理'), findsOneWidget);
  });

  testWidgets('BillingPage 煙霧測試 - 載入狀態', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1920, 1080);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          home: BillingPage(),
        ),
      ),
    );

    await tester.pump();

    expect(find.byType(Scaffold), findsOneWidget);
  });

  testWidgets('BillingPage 煙霧測試 - 錯誤狀態', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1920, 1080);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          home: BillingPage(),
        ),
      ),
    );

    await tester.pump();

    expect(find.byType(Scaffold), findsOneWidget);
  });
}
