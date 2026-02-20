import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_lib/shared_lib.dart';
import '../../../core/providers/core_providers.dart';

final b2bProductsProvider =
    FutureProvider.family<List<B2BProduct>, String?>((ref, categoryId) async {
  final pbService = ref.watch(pbServiceProvider);
  final authService = ref.watch(authServiceProvider);

  final currentUser = authService.currentUser;
  if (currentUser == null) return [];

  final supplierId = currentUser.id;

  String filter = 'supplier_id = "$supplierId"';

  if (categoryId != null && categoryId.isNotEmpty) {
    filter += ' && category_id = "$categoryId"';
  }

  final records = await pbService.getList(
    'b2b_products',
    filter: filter,
    sort: '-created',
    page: 1,
  );

  return records.map((record) => B2BProduct.fromRecord(record)).toList();
});

final b2bActiveProductsProvider = FutureProvider<List<B2BProduct>>((ref) async {
  final pbService = ref.watch(pbServiceProvider);
  final authService = ref.watch(authServiceProvider);

  final currentUser = authService.currentUser;
  if (currentUser == null) return [];

  final supplierId = currentUser.id;

  final records = await pbService.getList(
    'b2b_products',
    filter: 'supplier_id = "$supplierId" && status = "active"',
    sort: '-total_ordered',
    page: 1,
  );

  return records.map((record) => B2BProduct.fromRecord(record)).toList();
});

final b2bProductDetailProvider =
    FutureProvider.family<B2BProduct, String>((ref, productId) async {
  final pbService = ref.watch(pbServiceProvider);

  final record = await pbService.getOne('b2b_products', productId);
  return B2BProduct.fromRecord(record);
});

final b2bPriceTiersProvider =
    FutureProvider.family<List<PriceTier>, String>((ref, productId) async {
  final pbService = ref.watch(pbServiceProvider);

  final records = await pbService.getList(
    'b2b_price_tiers',
    filter: 'product_id = "$productId"',
    sort: 'min_quantity',
    page: 1,
  );

  return records.map((record) => PriceTier.fromRecord(record)).toList();
});

// 供應商商品搜尋狀態
class B2BProductsSearchState {
  final String query;
  final List<B2BProduct> results;
  final bool isLoading;

  const B2BProductsSearchState({
    this.query = '',
    this.results = const [],
    this.isLoading = false,
  });

  B2BProductsSearchState copyWith({
    String? query,
    List<B2BProduct>? results,
    bool? isLoading,
  }) {
    return B2BProductsSearchState(
      query: query ?? this.query,
      results: results ?? this.results,
      isLoading: isLoading ?? this.isLoading,
    );
  }
}

class B2BProductsSearchNotifier extends StateNotifier<B2BProductsSearchState> {
  final PbService _pbService;
  final AuthService _authService;

  B2BProductsSearchNotifier(this._pbService, this._authService)
      : super(const B2BProductsSearchState());

  Future<void> search(String query) async {
    if (query.isEmpty) {
      state = const B2BProductsSearchState();
      return;
    }

    state = state.copyWith(query: query, isLoading: true);

    try {
      final currentUser = _authService.currentUser;
      if (currentUser == null) {
        state = state.copyWith(results: [], isLoading: false);
        return;
      }

      final supplierId = currentUser.id;

      final records = await _pbService.getList(
        'b2b_products',
        filter:
            'supplier_id = "$supplierId" && (title ~ "$query" || description ~ "$query" || spec ~ "$query")',
        page: 1,
      );

      final products = records.map((r) => B2BProduct.fromRecord(r)).toList();
      state = state.copyWith(results: products, isLoading: false);
    } catch (e) {
      state = state.copyWith(results: [], isLoading: false);
    }
  }

  void clear() {
    state = const B2BProductsSearchState();
  }
}

final b2bProductsSearchProvider =
    StateNotifierProvider<B2BProductsSearchNotifier, B2BProductsSearchState>(
        (ref) {
  final pbService = ref.watch(pbServiceProvider);
  final authService = ref.watch(authServiceProvider);
  return B2BProductsSearchNotifier(pbService, authService);
});

// 供應商商品統計
final b2bProductsStatsProvider =
    FutureProvider<Map<String, dynamic>>((ref) async {
  final pbService = ref.watch(pbServiceProvider);
  final authService = ref.watch(authServiceProvider);

  final currentUser = authService.currentUser;
  if (currentUser == null) return {};

  final supplierId = currentUser.id;

  // 取得所有商品
  final records = await pbService.getList(
    'b2b_products',
    filter: 'supplier_id = "$supplierId"',
    page: 1,
  );

  final products = records.map((r) => B2BProduct.fromRecord(r)).toList();

  int activeCount = 0;
  int draftCount = 0;
  int closedCount = 0;
  int pausedCount = 0;
  int totalOrders = 0;
  double totalRevenue = 0;

  for (final product in products) {
    switch (product.status) {
      case 'active':
        activeCount++;
        break;
      case 'draft':
        draftCount++;
        break;
      case 'closed':
        closedCount++;
        break;
      case 'paused':
        pausedCount++;
        break;
    }

    totalOrders += product.totalOrdered;
    totalRevenue += product.basePrice * product.totalOrdered;
  }

  return {
    'total_products': products.length,
    'active_products': activeCount,
    'draft_products': draftCount,
    'closed_products': closedCount,
    'paused_products': pausedCount,
    'total_orders': totalOrders,
    'total_revenue': totalRevenue,
  };
});
