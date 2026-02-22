import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:consumer_app/features/location/providers/location_provider.dart';
import 'package:consumer_app/features/location/utils/distance_calculator.dart';
import '../data/browse_repository.dart';
import '../data/models/product_with_distance.dart';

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
  final BrowseRepository _repository;
  final Ref _ref;

  BrowseNotifier(this._repository, this._ref)
      : super(const BrowseState(products: []));

  /// 初始化商品瀏覽
  Future<void> initialize() async {
    try {
      state = state.copyWith(isLoading: true, error: null);

      // 檢查位置服務
      final locationState = _ref.read(locationProvider);
      if (locationState.currentPosition == null) {
        state = state.copyWith(
          isLoading: false,
          error: '請先開啟位置服務以瀏覽附近商品',
        );
        return;
      }

      // 載入商品
      await _loadProducts();
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: '初始化失敗: ${e.toString()}',
      );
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

      final products = await _repository.getNearbyProducts(
        latitude: position.latitude,
        longitude: position.longitude,
        radiusKm: 5.0,
        category: state.selectedCategory,
        searchQuery: state.searchQuery,
        page: state.currentPage,
        perPage: 20,
      );

      // 計算實際距離並篩選 5km 範圍內的商品
      final filteredProducts = _filterProductsByDistance(
        products,
        position.latitude,
        position.longitude,
      );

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

  /// 篩選 5km 範圍內的商品
  List<ProductWithDistance> _filterProductsByDistance(
    List<ProductWithDistance> products,
    double userLatitude,
    double userLongitude,
  ) {
    return products.where((product) {
      // 如果商品已有距離資訊，使用現有距離
      if (product.distance != null) {
        return product.distance! <= 5.0;
      }

      // 如果商品有團購主位置，計算實際距離
      if (product.leaderLatitude != null && product.leaderLongitude != null) {
        final distance = DistanceCalculator.calculateHaversineDistance(
          userLatitude,
          userLongitude,
          product.leaderLatitude!,
          product.leaderLongitude!,
        );
        return distance <= 5000; // 5km = 5000 公尺
      }

      // 如果沒有位置資訊，預設顯示
      return true;
    }).toList();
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
      final products = await _repository.getNearbyProducts(
        latitude: position.latitude,
        longitude: position.longitude,
        radiusKm: 5.0,
        category: state.selectedCategory,
        searchQuery: state.searchQuery,
        page: nextPage,
        perPage: 20,
      );

      // 計算實際距離並篩選 5km 範圍內的商品
      final filteredProducts = _filterProductsByDistance(
        products,
        position.latitude,
        position.longitude,
      );

      if (filteredProducts.isEmpty) {
        state = state.copyWith(
          isLoading: false,
          hasMore: false,
        );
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
  Future<ProductWithDistance?> getProductDetail(String productId) async {
    try {
      return await _repository.getProductDetail(productId);
    } catch (e) {
      state = state.copyWith(error: '取得商品詳情失敗: ${e.toString()}');
      return null;
    }
  }

  /// 取得團購主資訊
  Future<Map<String, dynamic>?> getLeaderInfo(String leaderId) async {
    try {
      return await _repository.getLeaderInfo(leaderId);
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
final browseProvider = StateNotifierProvider<BrowseNotifier, BrowseState>(
  (ref) {
    final pb = ref.watch(pocketBaseProvider);
    final repository = BrowseRepository(pb);
    return BrowseNotifier(repository, ref);
  },
);

/// PocketBase Provider
final pocketBaseProvider = Provider<PocketBase>(
  (ref) => PocketBase('http://localhost:8090'),
);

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
final browseInitializationProvider = FutureProvider<void>(
  (ref) async {
    final browseNotifier = ref.read(browseProvider.notifier);
    await browseNotifier.initialize();
  },
);
