import 'dart:math';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:b2bc_mobile_app/features/location/providers/location_provider.dart';
import 'package:b2bc_mobile_app/core/api/api_client.dart';
import 'package:b2bc_mobile_app/core/api/b2c_service.dart';
import 'package:b2bc_mobile_app/core/models/b2c_product.dart';
import '../models/product_with_distance.dart';

/// 商品瀏覽狀態
class BrowseState {
  final List<ProductWithDistance> products;
  final bool isLoading;
  final String? error;
  final String? selectedCategory;
  final String? searchQuery;
  final int currentPage;
  final bool hasMore;

  const BrowseState({
    required this.products,
    this.isLoading = false,
    this.error,
    this.selectedCategory,
    this.searchQuery,
    this.currentPage = 1,
    this.hasMore = true,
  });

  /// 是否有商品
  bool get hasProducts => products.isNotEmpty;

  /// 複製並更新
  BrowseState copyWith({
    List<ProductWithDistance>? products,
    bool? isLoading,
    String? error,
    String? selectedCategory,
    String? searchQuery,
    int? currentPage,
    bool? hasMore,
  }) {
    return BrowseState(
      products: products ?? this.products,
      isLoading: isLoading ?? this.isLoading,
      error: error ?? this.error,
      selectedCategory: selectedCategory ?? this.selectedCategory,
      searchQuery: searchQuery ?? this.searchQuery,
      currentPage: currentPage ?? this.currentPage,
      hasMore: hasMore ?? this.hasMore,
    );
  }

  @override
  String toString() {
    return 'BrowseState(products: ${products.length}, '
        'isLoading: $isLoading, error: $error, '
        'selectedCategory: $selectedCategory, '
        'searchQuery: $searchQuery, '
        'currentPage: $currentPage, hasMore: $hasMore)';
  }
}

/// 商品瀏覽 Provider
class BrowseNotifier extends StateNotifier<BrowseState> {
  final B2CService _b2cService;
  final Ref _ref;

  BrowseNotifier(this._b2cService, this._ref)
      : super(const BrowseState(products: []));

  /// 初始化商品瀏覽
  Future<void> initialize() async {
    try {
      state = state.copyWith(isLoading: true, error: null);

      // 檢查位置服務
      final locationState = _ref.read(locationProvider);
      if (locationState.currentPosition == null) {
        state = state.copyWith(isLoading: false, error: '請先開啟位置服務以瀏覽附近商品');
        return;
      }

      // 載入商品
      await _loadProducts();
    } catch (e) {
      state = state.copyWith(isLoading: false, error: '初始化失敗: ${e.toString()}');
    }
  }

  /// 載入商品
  Future<void> _loadProducts() async {
    try {
      final locationState = _ref.read(locationProvider);
      final position = locationState.currentPosition;
      if (position == null) {
        throw Exception('無法取得位置資訊');
      }

      // 使用 B2C API 服務獲取附近商品
      final response = await _b2cService.searchNearbyProducts(
        latitude: position.latitude,
        longitude: position.longitude,
        radiusKm: 5.0,
        category: state.selectedCategory,
        keyword: state.searchQuery,
        page: state.currentPage,
        limit: 20,
      );

      final products = response.products;

      // 將 B2CProduct 轉換為 ProductWithDistance
      final productsWithDistance = products.map((product) {
        // 計算距離（如果 API 沒有提供）
        double? distance;
        if (product.leaderLatitude != null && product.leaderLongitude != null) {
          distance = _calculateDistance(
            position.latitude,
            position.longitude,
            product.leaderLatitude!,
            product.leaderLongitude!,
          );
        }

        return ProductWithDistance(
          product: product,
          distance: distance,
          leaderLatitude: product.leaderLatitude,
          leaderLongitude: product.leaderLongitude,
        );
      }).toList();

      // 篩選 5km 範圍內的商品
      final filteredProducts = productsWithDistance.where((product) {
        return product.distance == null || product.distance! <= 5000;
      }).toList();

      state = state.copyWith(
        products: filteredProducts,
        isLoading: false,
        hasMore: products.length >= 20, // 如果返回 20 個商品，可能還有更多
      );
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: '載入商品失敗: ${e.toString()}',
      );
    }
  }

  /// 計算兩個坐標點之間的距離（單位：公尺）
  double _calculateDistance(
    double lat1,
    double lon1,
    double lat2,
    double lon2,
  ) {
    const earthRadius = 6371000.0; // 地球半徑（公尺）

    final lat1Rad = _degreesToRadians(lat1);
    final lon1Rad = _degreesToRadians(lon1);
    final lat2Rad = _degreesToRadians(lat2);
    final lon2Rad = _degreesToRadians(lon2);

    final dLat = lat2Rad - lat1Rad;
    final dLon = lon2Rad - lon1Rad;

    final a = sin(dLat / 2) * sin(dLat / 2) +
        cos(lat1Rad) * cos(lat2Rad) * sin(dLon / 2) * sin(dLon / 2);
    final c = 2 * atan2(sqrt(a), sqrt(1 - a));

    return earthRadius * c;
  }

  /// 角度轉弧度
  double _degreesToRadians(double degrees) {
    return degrees * (pi / 180);
  }

  /// 重新整理商品
  Future<void> refresh() async {
    state = state.copyWith(
      products: [],
      currentPage: 1,
      hasMore: true,
      error: null,
    );
    await _loadProducts();
  }

  /// 載入更多商品
  Future<void> loadMore() async {
    if (state.isLoading || !state.hasMore) return;

    try {
      state = state.copyWith(isLoading: true, error: null);

      final locationState = _ref.read(locationProvider);
      final position = locationState.currentPosition;
      if (position == null) {
        throw Exception('無法取得位置資訊');
      }

      final nextPage = state.currentPage + 1;

      // 使用 B2C API 服務獲取更多商品
      final response = await _b2cService.searchNearbyProducts(
        latitude: position.latitude,
        longitude: position.longitude,
        radiusKm: 5.0,
        category: state.selectedCategory,
        keyword: state.searchQuery,
        page: nextPage,
        limit: 20,
      );

      final products = response.products;

      // 將 B2CProduct 轉換為 ProductWithDistance
      final productsWithDistance = products.map((product) {
        // 計算距離（如果 API 沒有提供）
        double? distance;
        if (product.leaderLatitude != null && product.leaderLongitude != null) {
          distance = _calculateDistance(
            position.latitude,
            position.longitude,
            product.leaderLatitude!,
            product.leaderLongitude!,
          );
        }

        return ProductWithDistance(
          product: product,
          distance: distance,
          leaderLatitude: product.leaderLatitude,
          leaderLongitude: product.leaderLongitude,
        );
      }).toList();

      // 篩選 5km 範圍內的商品
      final filteredProducts = productsWithDistance.where((product) {
        return product.distance == null || product.distance! <= 5000;
      }).toList();

      if (filteredProducts.isEmpty) {
        state = state.copyWith(isLoading: false, hasMore: false);
        return;
      }

      state = state.copyWith(
        products: [...state.products, ...filteredProducts],
        isLoading: false,
        currentPage: nextPage,
        hasMore: products.length >= 20,
      );
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: '載入更多商品失敗: ${e.toString()}',
      );
    }
  }

  /// 搜尋商品
  Future<void> search(String query) async {
    state = state.copyWith(
      searchQuery: query.isNotEmpty ? query : null,
      products: [],
      currentPage: 1,
      hasMore: true,
      error: null,
    );
    await _loadProducts();
  }

  /// 篩選類別
  Future<void> filterByCategory(String? category) async {
    state = state.copyWith(
      selectedCategory: category,
      products: [],
      currentPage: 1,
      hasMore: true,
      error: null,
    );
    await _loadProducts();
  }

  /// 清除搜尋
  Future<void> clearSearch() async {
    state = state.copyWith(
      searchQuery: null,
      products: [],
      currentPage: 1,
      hasMore: true,
      error: null,
    );
    await _loadProducts();
  }

  /// 清除篩選
  Future<void> clearFilters() async {
    state = state.copyWith(
      selectedCategory: null,
      searchQuery: null,
      products: [],
      currentPage: 1,
      hasMore: true,
      error: null,
    );
    await _loadProducts();
  }

  /// 取得商品詳情
  Future<B2CProduct?> getProductDetail(String productId) async {
    try {
      return await _b2cService.getProduct(productId);
    } catch (e) {
      state = state.copyWith(error: '取得商品詳情失敗: ${e.toString()}');
      return null;
    }
  }

  /// 取得團購主資訊
  Future<Map<String, dynamic>?> getLeaderInfo(String leaderId) async {
    try {
      // 這裡需要實現獲取團購主資訊的 API 呼叫
      // 暫時返回空值
      return null;
    } catch (e) {
      state = state.copyWith(error: '取得團購主資訊失敗: ${e.toString()}');
      return null;
    }
  }

  /// 清除錯誤
  void clearError() {
    state = state.copyWith(error: null);
  }
}

/// Provider 定義
final browseProvider = StateNotifierProvider<BrowseNotifier, BrowseState>((
  ref,
) {
  final b2cService = ref.watch(b2cServiceProvider);
  return BrowseNotifier(b2cService, ref);
});

/// B2C 服務 Provider
final b2cServiceProvider = Provider<B2CService>((ref) {
  final apiClient = ref.watch(apiClientProvider);
  return B2CService(apiClient);
});

/// 商品列表選擇器
final productsProvider = Provider<List<ProductWithDistance>>(
  (ref) => ref.watch(browseProvider).products,
);

final isLoadingProductsProvider = Provider<bool>(
  (ref) => ref.watch(browseProvider).isLoading,
);

final browseErrorProvider = Provider<String?>(
  (ref) => ref.watch(browseProvider).error,
);

final hasProductsProvider = Provider<bool>(
  (ref) => ref.watch(browseProvider).hasProducts,
);

final selectedCategoryProvider = Provider<String?>(
  (ref) => ref.watch(browseProvider).selectedCategory,
);

final searchQueryProvider = Provider<String?>(
  (ref) => ref.watch(browseProvider).searchQuery,
);

/// 商品瀏覽初始化 Provider
final browseInitializationProvider = FutureProvider<void>((ref) async {
  final browseNotifier = ref.read(browseProvider.notifier);
  await browseNotifier.initialize();
});
