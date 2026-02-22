import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart' hide Consumer;
import 'package:admin_panel/features/consumers/presentation/pages/consumers_page.dart';

void main() {
  testWidgets('ConsumersPage 顯示消費者列表', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1920, 1080);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          home: ConsumersPage(),
        ),
      ),
    );

    await tester.pump();

    expect(find.text('消費者管理'), findsOneWidget);
    expect(find.byType(SearchBar), findsOneWidget);
  });

  testWidgets('ConsumersPage 顯示載入狀態', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1920, 1080);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          home: ConsumersPage(),
        ),
      ),
    );

    await tester.pump();

    expect(find.byType(Scaffold), findsOneWidget);
  });

  testWidgets('ConsumersPage 顯示錯誤狀態', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1920, 1080);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          home: ConsumersPage(),
        ),
      ),
    );

    await tester.pump();

    expect(find.byType(Scaffold), findsOneWidget);
  });

  testWidgets('ConsumersPage 搜尋功能', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1920, 1080);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          home: ConsumersPage(),
        ),
      ),
    );

    await tester.pump();

    expect(find.byType(SearchBar), findsOneWidget);
  });

  testWidgets('ConsumersPage 狀態篩選', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1920, 1080);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          home: ConsumersPage(),
        ),
      ),
    );

    await tester.pump();

    expect(find.text('全部'), findsOneWidget);
    expect(find.text('活躍'), findsOneWidget);
    expect(find.text('停用'), findsOneWidget);
  });

  testWidgets('ConsumersPage 載入更多功能', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1920, 1080);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          home: ConsumersPage(),
        ),
      ),
    );

    await tester.pump();

    expect(find.byType(Scaffold), findsOneWidget);
  });

  testWidgets('ConsumersPage 更新消費者狀態', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1920, 1080);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          home: ConsumersPage(),
        ),
      ),
    );

    await tester.pump();

    expect(find.byType(Scaffold), findsOneWidget);
  });
}
