import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:shared_lib/shared_lib.dart';

import '../data/models/shop_product_model.dart';

class ShopProductsState {
  final List<ShopProduct> products;
  final bool isLoading;
  final String? error;
  final ShopProduct? selectedProduct;
  final String searchQuery;
  final String filterStatus;

  ShopProductsState({
    this.products = const [],
    this.isLoading = false,
    this.error,
    this.selectedProduct,
    this.searchQuery = '',
    this.filterStatus = 'all',
  });

  ShopProductsState copyWith({
    List<ShopProduct>? products,
    bool? isLoading,
    String? error,
    ShopProduct? selectedProduct,
    String? searchQuery,
    String? filterStatus,
  }) {
    return ShopProductsState(
      products: products ?? this.products,
      isLoading: isLoading ?? this.isLoading,
      error: error ?? this.error,
      selectedProduct: selectedProduct ?? this.selectedProduct,
      searchQuery: searchQuery ?? this.searchQuery,
      filterStatus: filterStatus ?? this.filterStatus,
    );
  }

  List<ShopProduct> get filteredProducts {
    var filtered = products;

    // 搜尋過濾
    if (searchQuery.isNotEmpty) {
      filtered = filtered.where((product) {
        return product.title
                .toLowerCase()
                .contains(searchQuery.toLowerCase()) ||
            product.description
                .toLowerCase()
                .contains(searchQuery.toLowerCase());
      }).toList();
    }

    // 狀態過濾
    if (filterStatus != 'all') {
      filtered =
          filtered.where((product) => product.status == filterStatus).toList();
    }

    return filtered;
  }

  double get totalRevenue {
    return products.fold(0.0, (sum, product) {
      return sum + (product.retailPrice * product.soldCount);
    });
  }

  double get totalProfit {
    return products.fold(0.0, (sum, product) {
      return sum + (product.profit * product.soldCount);
    });
  }

  int get totalSoldCount {
    return products.fold(0, (sum, product) => sum + product.soldCount);
  }

  int get activeProductsCount {
    return products.where((p) => p.status == 'active').length;
  }

  int get lowStockProductsCount {
    return products
        .where((p) => p.availableStock < 10 && p.status == 'active')
        .length;
  }
}

class ShopProductsNotifier extends StateNotifier<ShopProductsState> {
  final Ref ref;
  final PbService pbService;

  ShopProductsNotifier(this.ref, this.pbService) : super(ShopProductsState());

  Future<void> loadProducts() async {
    try {
      state = state.copyWith(isLoading: true, error: null);

      final pb = PocketBase('http://localhost:8090');
      final currentUser = pb.authStore.record;
      if (currentUser == null) {
        throw Exception('請先登入');
      }

      final leaderId = currentUser.id;
      final response = await pbService.getList(
        'b2c_products',
        filter: 'leader_id = "$leaderId"',
        sort: '-created',
      );

      final products = response
          .map((record) => ShopProduct.fromJson(record.toJson()))
          .toList();
      state = state.copyWith(products: products, isLoading: false);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  Future<ShopProduct?> createProduct({
    required String title,
    required String description,
    required double purchasePrice,
    required double retailPrice,
    required int stock,
    String? sourceB2BProductId,
    List<String>? images,
  }) async {
    try {
      final pb = PocketBase('http://localhost:8090');
      final currentUser = pb.authStore.record;
      if (currentUser == null) {
        throw Exception('請先登入');
      }

      final leaderId = currentUser.id;
      final record = await pbService.create('b2c_products', {
        'leader_id': leaderId,
        'source_b2b_product_id': sourceB2BProductId,
        'title': title,
        'description': description,
        'images': images ?? [],
        'purchase_price': purchasePrice,
        'retail_price': retailPrice,
        'stock': stock,
        'sold_count': 0,
        'status': 'active',
      });

      final newProduct = ShopProduct.fromJson(record.toJson());
      state = state.copyWith(products: [...state.products, newProduct]);
      return newProduct;
    } catch (e) {
      state = state.copyWith(error: e.toString());
      return null;
    }
  }

  Future<bool> updateProduct(
      String productId, Map<String, dynamic> updates) async {
    try {
      await pbService.update('b2c_products', productId, updates);

      final updatedProducts = state.products.map((product) {
        if (product.id == productId) {
          return product.copyWith(
            title: updates['title'] ?? product.title,
            description: updates['description'] ?? product.description,
            purchasePrice: updates['purchase_price'] ?? product.purchasePrice,
            retailPrice: updates['retail_price'] ?? product.retailPrice,
            stock: updates['stock'] ?? product.stock,
            status: updates['status'] ?? product.status,
          );
        }
        return product;
      }).toList();

      state = state.copyWith(products: updatedProducts);
      return true;
    } catch (e) {
      state = state.copyWith(error: e.toString());
      return false;
    }
  }

  Future<bool> deleteProduct(String productId) async {
    try {
      await pbService.delete('b2c_products', productId);
      final filteredProducts =
          state.products.where((p) => p.id != productId).toList();
      state = state.copyWith(products: filteredProducts);
      return true;
    } catch (e) {
      state = state.copyWith(error: e.toString());
      return false;
    }
  }

  Future<bool> updateStock(String productId, int newStock) async {
    try {
      await pbService.update('b2c_products', productId, {
        'stock': newStock,
      });

      final updatedProducts = state.products.map((product) {
        if (product.id == productId) {
          return product.copyWith(stock: newStock);
        }
        return product;
      }).toList();

      state = state.copyWith(products: updatedProducts);
      return true;
    } catch (e) {
      state = state.copyWith(error: e.toString());
      return false;
    }
  }

  Future<bool> updateStatus(String productId, String newStatus) async {
    try {
      await pbService.update('b2c_products', productId, {
        'status': newStatus,
      });

      final updatedProducts = state.products.map((product) {
        if (product.id == productId) {
          return product.copyWith(status: newStatus);
        }
        return product;
      }).toList();

      state = state.copyWith(products: updatedProducts);
      return true;
    } catch (e) {
      state = state.copyWith(error: e.toString());
      return false;
    }
  }

  void setSearchQuery(String query) {
    state = state.copyWith(searchQuery: query);
  }

  void setFilterStatus(String status) {
    state = state.copyWith(filterStatus: status);
  }

  void selectProduct(ShopProduct? product) {
    state = state.copyWith(selectedProduct: product);
  }
}

final shopProductsProvider =
    StateNotifierProvider<ShopProductsNotifier, ShopProductsState>((ref) {
  final pb = PocketBase('http://localhost:8090');
  final pbService = PbService(pb);
  return ShopProductsNotifier(ref, pbService);
});
