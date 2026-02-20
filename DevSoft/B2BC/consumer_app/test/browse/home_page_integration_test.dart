import 'dart:async';
import 'dart:io';
import 'dart:typed_data';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:mocktail/mocktail.dart';
import 'package:consumer_app/main_updated.dart';
import 'package:consumer_app/features/browse/providers/browse_provider.dart';
import 'package:consumer_app/features/browse/data/browse_repository.dart';
import 'package:consumer_app/features/browse/data/models/product_with_distance.dart';
import 'package:consumer_app/features/location/providers/location_provider.dart';
import 'package:consumer_app/features/location/services/geolocator_service.dart';
import 'package:shared_lib/shared_lib.dart';

/// HTTP 覆蓋類別，用於模擬 NetworkImage 請求
class _TestHttpOverrides extends HttpOverrides {
  @override
  HttpClient createHttpClient(SecurityContext? context) {
    final client = MockHttpClient();
    return client;
  }
}

/// 模擬的 HttpClient，攔截圖片請求並返回 PNG 圖片
class MockHttpClient implements HttpClient {
  final List<MockHttpClientRequest> _requests = [];

  @override
  bool autoUncompress = true;

  @override
  Future<HttpClientRequest> getUrl(Uri url) async {
    final request = MockHttpClientRequest(url);
    _requests.add(request);
    return request;
  }

  // 實現其他必要的方法，但對於測試而言，只需實現 getUrl
  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

/// 模擬的 HttpClientRequest
class MockHttpClientRequest implements HttpClientRequest {
  final Uri url;
  final HttpHeaders headers = MockHttpHeaders();

  MockHttpClientRequest(this.url);

  @override
  Future<HttpClientResponse> close() async {
    // 返回一個模擬的響應，包含 PNG 圖片
    return MockHttpClientResponse(url);
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

/// 模擬的 HttpClientResponse
class MockHttpClientResponse implements HttpClientResponse {
  final Uri url;

  MockHttpClientResponse(this.url);

  @override
  int get statusCode => 200;

  @override
  int get contentLength => _pngBytes.length;

  @override
  HttpClientResponseCompressionState get compressionState =>
      HttpClientResponseCompressionState.notCompressed;

  @override
  StreamSubscription<Uint8List> listen(
    void Function(Uint8List event)? onData, {
    Function? onError,
    void Function()? onDone,
    bool? cancelOnError,
  }) {
    // 返回 PNG 圖片的字節流
    final controller = StreamController<Uint8List>();
    controller.add(_pngBytes);
    controller.close();
    return controller.stream.listen(onData,
        onError: onError, onDone: onDone, cancelOnError: cancelOnError);
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

/// 模擬的 HttpHeaders
class MockHttpHeaders implements HttpHeaders {
  final Map<String, List<String>> _headers = {};

  @override
  void add(String name, Object value, {bool preserveHeaderCase = false}) {
    _headers[name] = [value.toString()];
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

/// 1x1 透明 PNG 圖片（base64 編碼）
final _pngBytes = base64Decode(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
);

/// 創建模擬產品列表
List<ProductWithDistance> _createMockProducts() {
  final b2cProduct = B2CProduct(
    id: 'test_product_1',
    title: '範例商品',
    description: '測試商品描述',
    // 使用占位符圖片 URL，測試框架會返回 400 錯誤但測試可以繼續
    images: ['https://via.placeholder.com/150'],
    basePrice: 100.0,
    retailPrice: 120.0,
    capacity: 50,
    totalOrdered: 25,
    status: 'active',
    timeStart: DateTime.now(),
    timeEnd: DateTime.now().add(const Duration(days: 3)),
    leaderId: 'leader_1',
    sourceB2BProductId: 'b2b_product_1',
    leaderName: '測試團購主',
    pickupPointId: 'pickup_1',
  );

  return [
    ProductWithDistance.fromB2CProduct(
      b2cProduct,
      distance: 2.5,
      leaderName: '測試團購主',
      category: '生鮮食品',
      unit: '份',
      specifications: {'產地': '台灣'},
    ),
  ];
}

/// Mock BrowseRepository
class MockBrowseRepository extends Mock implements BrowseRepository {}

/// Mock BrowseNotifier 繼承自 BrowseNotifier，用於測試
class MockBrowseNotifier extends BrowseNotifier {
  MockBrowseNotifier({
    required BrowseRepository repository,
    required Ref ref,
    required BrowseState initialState,
  }) : super(repository, ref) {
    state = initialState;
  }
}

/// 創建模擬的 BrowseState
BrowseState _createMockBrowseState({bool isLoading = false}) {
  return BrowseState(
    products: isLoading ? [] : _createMockProducts(),
    isLoading: isLoading,
    error: null,
    selectedCategory: null,
    searchQuery: null,
    currentPage: 1,
    hasMore: false,
  );
}

/// 創建模擬的 LocationState
LocationState _createMockLocationState() {
  return LocationState(
    currentPosition: Position(
      latitude: 25.0330,
      longitude: 121.5654,
      timestamp: DateTime.now(),
      accuracy: 10.0,
      altitude: 0.0,
      heading: 0.0,
      speed: 0.0,
      speedAccuracy: 0.0,
      altitudeAccuracy: 0.0,
      headingAccuracy: 0.0,
    ),
    isLoading: false,
    error: null,
    permissionGranted: true,
    locationServiceEnabled: true,
  );
}

/// 模擬的 LocationNotifier，用於測試
class MockLocationNotifier extends LocationNotifier {
  MockLocationNotifier(LocationState initialState) {
    state = initialState;
  }
}

void main() {
  // 初始化測試綁定
  TestWidgetsFlutterBinding.ensureInitialized();

  // 設置 HTTP 覆蓋以處理 NetworkImage 請求
  setUpAll(() {
    HttpOverrides.global = _TestHttpOverrides();
  });

  group('HomePage Integration Tests', () {
    late MockBrowseRepository mockRepository;

    setUp(() {
      mockRepository = MockBrowseRepository();
    });

    testWidgets('App launches and shows home page',
        (WidgetTester tester) async {
      // 創建模擬產品列表
      final mockProducts = _createMockProducts();

      // 啟動應用程式，覆蓋相關 providers 以提供模擬數據
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            locationProvider.overrideWith(
                (ref) => MockLocationNotifier(_createMockLocationState())),
            browseProvider.overrideWith((ref) => MockBrowseNotifier(
                  repository: mockRepository,
                  ref: ref,
                  initialState: _createMockBrowseState(),
                )),
          ],
          child: ConsumerApp(),
        ),
      );

      // 等待應用程式初始化
      await tester.pumpAndSettle(const Duration(seconds: 2));

      // 驗證應用程式標題
      expect(find.text('附近團購商品'), findsOneWidget);

      // 驗證搜尋框存在
      expect(find.byType(TextField), findsOneWidget);

      // 驗證類別篩選器存在
      expect(find.text('全部'), findsOneWidget);
      expect(find.text('生鮮食品'), findsOneWidget);
      expect(find.text('生活用品'), findsOneWidget);
    });

    testWidgets('HomePage shows loading indicator initially',
        (WidgetTester tester) async {
      // 創建一個初始為載入狀態的 mock notifier
      late MockBrowseNotifier notifier;

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            locationProvider.overrideWith(
                (ref) => MockLocationNotifier(_createMockLocationState())),
            browseProvider.overrideWith((ref) {
              notifier = MockBrowseNotifier(
                repository: mockRepository,
                ref: ref,
                initialState: _createMockBrowseState(isLoading: true),
              );
              return notifier;
            }),
          ],
          child: ConsumerApp(),
        ),
      );

      // 初始載入狀態
      await tester.pump();

      // 驗證載入指示器存在
      expect(find.byType(CircularProgressIndicator), findsOneWidget);

      // 更新狀態為載入完成
      notifier.state = _createMockBrowseState(isLoading: false);
      await tester.pump();

      // 驗證載入指示器消失
      expect(find.byType(CircularProgressIndicator), findsNothing);
    });

    testWidgets('HomePage shows products after loading',
        (WidgetTester tester) async {
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            locationProvider.overrideWith(
                (ref) => MockLocationNotifier(_createMockLocationState())),
            browseProvider.overrideWith((ref) => MockBrowseNotifier(
                  repository: mockRepository,
                  ref: ref,
                  initialState: _createMockBrowseState(),
                )),
          ],
          child: ConsumerApp(),
        ),
      );

      // 等待載入完成
      await tester.pumpAndSettle(const Duration(seconds: 3));

      // 驗證商品卡片存在
      expect(find.byType(Card), findsWidgets);

      // 驗證商品標題存在
      expect(find.textContaining('範例商品'), findsWidgets);

      // 驗證價格顯示
      expect(find.textContaining('NT\$'), findsWidgets);
    });

    testWidgets('HomePage search functionality works',
        (WidgetTester tester) async {
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            locationProvider.overrideWith(
                (ref) => MockLocationNotifier(_createMockLocationState())),
            browseProvider.overrideWith((ref) => MockBrowseNotifier(
                  repository: mockRepository,
                  ref: ref,
                  initialState: _createMockBrowseState(),
                )),
          ],
          child: ConsumerApp(),
        ),
      );

      await tester.pumpAndSettle(const Duration(seconds: 3));

      // 找到搜尋框
      final searchField = find.byType(TextField);
      expect(searchField, findsOneWidget);

      // 輸入搜尋文字
      await tester.enterText(searchField, '生鮮');
      await tester.pump();

      // 驗證搜尋文字已輸入
      expect(find.text('生鮮'), findsOneWidget);
    });

    testWidgets('HomePage category filter works', (WidgetTester tester) async {
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            locationProvider.overrideWith(
                (ref) => MockLocationNotifier(_createMockLocationState())),
            browseProvider.overrideWith((ref) => MockBrowseNotifier(
                  repository: mockRepository,
                  ref: ref,
                  initialState: _createMockBrowseState(),
                )),
          ],
          child: ConsumerApp(),
        ),
      );

      await tester.pumpAndSettle(const Duration(seconds: 3));

      // 點擊生鮮食品類別
      await tester.tap(find.text('生鮮食品'));
      await tester.pumpAndSettle();

      // 驗證頁面仍然正常顯示
      expect(find.text('附近團購商品'), findsOneWidget);
      expect(find.byType(Card), findsWidgets);
    });
  });
}
