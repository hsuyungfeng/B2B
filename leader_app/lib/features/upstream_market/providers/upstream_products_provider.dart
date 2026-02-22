import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:shared_lib/shared_lib.dart';

class UpstreamProductsState {
  final List<B2BProduct> products;
  final bool isLoading;
  final String? error;
  final String? searchQuery;
  final String? selectedCategory;

  const UpstreamProductsState({
    this.products = const [],
    this.isLoading = false,
    this.error,
    this.searchQuery,
    this.selectedCategory,
  });

  UpstreamProductsState copyWith({
    List<B2BProduct>? products,
    bool? isLoading,
    String? error,
    String? searchQuery,
    String? selectedCategory,
  }) {
    return UpstreamProductsState(
      products: products ?? this.products,
      isLoading: isLoading ?? this.isLoading,
      error: error ?? this.error,
      searchQuery: searchQuery ?? this.searchQuery,
      selectedCategory: selectedCategory ?? this.selectedCategory,
    );
  }
}

class UpstreamProductsNotifier extends StateNotifier<UpstreamProductsState> {
  final PocketBase pb;
  final PbService pbService;

  UpstreamProductsNotifier(this.pb)
      : pbService = PbService(pb),
        super(const UpstreamProductsState());

  Future<void> loadProducts() async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      // 從供應商商品集合中取得商品
      final records = await pbService.getList(
        'supplier_products',
        filter: 'status = "active"', // 只顯示活躍商品
        sort: '-created', // 最新優先
      );

      final products =
          records.map((record) => B2BProduct.fromRecord(record)).toList();
      state = state.copyWith(products: products, isLoading: false);
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: '載入商品失敗: $e',
      );
    }
  }

  Future<void> searchProducts(String query) async {
    state = state.copyWith(searchQuery: query, isLoading: true);
    try {
      String filter = 'status = "active"';
      if (query.isNotEmpty) {
        filter += ' && (title ~ "${query}" || description ~ "${query}")';
      }
      if (state.selectedCategory != null) {
        filter += ' && category_id = "${state.selectedCategory}"';
      }

      final records = await pbService.getList(
        'supplier_products',
        filter: filter,
        sort: '-created',
      );

      final products =
          records.map((record) => B2BProduct.fromRecord(record)).toList();
      state = state.copyWith(products: products, isLoading: false);
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: '搜尋商品失敗: $e',
      );
    }
  }

  Future<void> filterByCategory(String? categoryId) async {
    state = state.copyWith(selectedCategory: categoryId, isLoading: true);
    try {
      String filter = 'status = "active"';
      if (categoryId != null) {
        filter += ' && category_id = "$categoryId"';
      }
      if (state.searchQuery?.isNotEmpty == true) {
        filter +=
            ' && (title ~ "${state.searchQuery}" || description ~ "${state.searchQuery}")';
      }

      final records = await pbService.getList(
        'supplier_products',
        filter: filter,
        sort: '-created',
      );

      final products =
          records.map((record) => B2BProduct.fromRecord(record)).toList();
      state = state.copyWith(products: products, isLoading: false);
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: '篩選商品失敗: $e',
      );
    }
  }

  Future<void> refresh() async {
    await loadProducts();
  }

  // 取得商品類別
  Future<List<Map<String, dynamic>>> getCategories() async {
    try {
      final records = await pbService.getList('product_categories');
      return records.map((record) {
        return {
          'id': record.id,
          'name': record.getStringValue('name') ?? '未分類',
          'icon': record.getStringValue('icon') ?? 'category',
        };
      }).toList();
    } catch (e) {
      return [];
    }
  }

  // 建立團購訂單
  Future<void> createGroupBuyOrder({
    required String productId,
    required int quantity,
    required String pickupLocation,
    required DateTime pickupDate,
    String? notes,
  }) async {
    try {
      // 這裡需要實作建立團購訂單的邏輯
      // 實際應用中會建立訂單記錄並通知供應商
      await Future.delayed(const Duration(seconds: 1)); // 模擬 API 呼叫

      // 暫時回傳成功
      return;
    } catch (e) {
      throw Exception('建立團購訂單失敗: $e');
    }
  }
}

final upstreamProductsProvider =
    StateNotifierProvider<UpstreamProductsNotifier, UpstreamProductsState>(
        (ref) {
  final pb = PocketBase('http://localhost:8090');
  return UpstreamProductsNotifier(pb);
});
