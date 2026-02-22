import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../providers/shop_products_provider.dart';
import '../../data/models/shop_product_model.dart';
import '../widgets/shop_product_card.dart';
import '../widgets/create_product_dialog.dart';

class ShopProductsListPage extends ConsumerStatefulWidget {
  const ShopProductsListPage({super.key});

  @override
  ConsumerState<ShopProductsListPage> createState() =>
      _ShopProductsListPageState();
}

class _ShopProductsListPageState extends ConsumerState<ShopProductsListPage> {
  final _searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(shopProductsProvider.notifier).loadProducts();
    });
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final productsState = ref.watch(shopProductsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('我的商品'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () =>
                ref.read(shopProductsProvider.notifier).loadProducts(),
          ),
        ],
      ),
      body: Column(
        children: [
          _buildSearchBar(),
          _buildStatsBar(productsState),
          _buildFilterChips(),
          Expanded(child: _buildProductsList(productsState)),
        ],
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showCreateProductDialog(context),
        child: const Icon(Icons.add),
      ),
    );
  }

  Widget _buildSearchBar() {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: TextField(
        controller: _searchController,
        decoration: InputDecoration(
          hintText: '搜尋商品名稱或描述...',
          prefixIcon: const Icon(Icons.search),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
          ),
          suffixIcon: IconButton(
            icon: const Icon(Icons.clear),
            onPressed: () {
              _searchController.clear();
              ref.read(shopProductsProvider.notifier).setSearchQuery('');
            },
          ),
        ),
        onChanged: (value) {
          ref.read(shopProductsProvider.notifier).setSearchQuery(value);
        },
      ),
    );
  }

  Widget _buildStatsBar(ShopProductsState state) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      color: Colors.grey[50],
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceAround,
        children: [
          _buildStatItem('總營收', '\$${state.totalRevenue.toStringAsFixed(0)}',
              Colors.green),
          _buildStatItem(
              '總利潤', '\$${state.totalProfit.toStringAsFixed(0)}', Colors.blue),
          _buildStatItem('總銷量', '${state.totalSoldCount}', Colors.orange),
          _buildStatItem('低庫存', '${state.lowStockProductsCount}', Colors.red),
        ],
      ),
    );
  }

  Widget _buildStatItem(String label, String value, Color color) {
    return Column(
      children: [
        Text(
          value,
          style: TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.bold,
            color: color,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          label,
          style: const TextStyle(fontSize: 12, color: Colors.grey),
        ),
      ],
    );
  }

  Widget _buildFilterChips() {
    final filters = [
      {'label': '全部', 'value': 'all'},
      {'label': '銷售中', 'value': 'active'},
      {'label': '已暫停', 'value': 'paused'},
      {'label': '已售完', 'value': 'sold_out'},
      {'label': '已封存', 'value': 'archived'},
    ];

    final currentFilter = ref.watch(shopProductsProvider).filterStatus;

    return SizedBox(
      height: 50,
      child: ListView.builder(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        itemCount: filters.length,
        itemBuilder: (context, index) {
          final filter = filters[index];
          return Padding(
            padding: const EdgeInsets.only(right: 8),
            child: FilterChip(
              label: Text(filter['label']!),
              selected: currentFilter == filter['value'],
              onSelected: (selected) {
                ref
                    .read(shopProductsProvider.notifier)
                    .setFilterStatus(filter['value']!);
              },
            ),
          );
        },
      ),
    );
  }

  Widget _buildProductsList(ShopProductsState state) {
    if (state.isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    if (state.error != null) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text('錯誤: ${state.error}'),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () =>
                  ref.read(shopProductsProvider.notifier).loadProducts(),
              child: const Text('重試'),
            ),
          ],
        ),
      );
    }

    final filteredProducts = state.filteredProducts;

    if (filteredProducts.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.inventory, size: 64, color: Colors.grey),
            const SizedBox(height: 16),
            const Text(
              '尚未建立任何商品',
              style: TextStyle(fontSize: 18, color: Colors.grey),
            ),
            const SizedBox(height: 8),
            const Text(
              '點擊右下角 + 按鈕建立第一個商品',
              style: TextStyle(color: Colors.grey),
            ),
            const SizedBox(height: 24),
            ElevatedButton(
              onPressed: () => _showCreateProductDialog(context),
              child: const Text('建立商品'),
            ),
          ],
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: () async {
        await ref.read(shopProductsProvider.notifier).loadProducts();
      },
      child: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: filteredProducts.length,
        itemBuilder: (context, index) {
          final product = filteredProducts[index];
          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: ShopProductCard(
              product: product,
              onTap: () => _navigateToProductDetail(context, product),
              onEdit: () => _showEditProductDialog(context, product),
              onDelete: () => _showDeleteConfirmation(context, product),
              onUpdateStock: (newStock) =>
                  _updateStock(context, product, newStock),
              onUpdateStatus: (newStatus) =>
                  _updateStatus(context, product, newStatus),
            ),
          );
        },
      ),
    );
  }

  Future<void> _showCreateProductDialog(BuildContext context) async {
    final result = await showDialog<Map<String, dynamic>>(
      context: context,
      builder: (context) => const CreateProductDialog(),
    );

    if (result != null) {
      final notifier = ref.read(shopProductsProvider.notifier);
      final newProduct = await notifier.createProduct(
        title: result['title']!,
        description: result['description']!,
        purchasePrice: result['purchasePrice']!,
        retailPrice: result['retailPrice']!,
        stock: result['stock']!,
        sourceB2BProductId: result['sourceB2BProductId'],
        images: result['images'],
      );

      if (newProduct != null) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('商品建立成功')),
        );
      }
    }
  }

  Future<void> _showEditProductDialog(
      BuildContext context, ShopProduct product) async {
    final result = await showDialog<Map<String, dynamic>>(
      context: context,
      builder: (context) => CreateProductDialog(
        initialTitle: product.title,
        initialDescription: product.description,
        initialPurchasePrice: product.purchasePrice,
        initialRetailPrice: product.retailPrice,
        initialStock: product.stock,
        isEditMode: true,
      ),
    );

    if (result != null) {
      final notifier = ref.read(shopProductsProvider.notifier);
      final success = await notifier.updateProduct(product.id, {
        'title': result['title'],
        'description': result['description'],
        'purchase_price': result['purchasePrice'],
        'retail_price': result['retailPrice'],
        'stock': result['stock'],
      });

      if (success) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('商品更新成功')),
        );
      }
    }
  }

  Future<void> _showDeleteConfirmation(
      BuildContext context, ShopProduct product) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('確認刪除'),
        content: Text('確定要刪除商品「${product.title}」嗎？此操作無法復原。'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text('取消'),
          ),
          TextButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: const Text('刪除', style: TextStyle(color: Colors.red)),
          ),
        ],
      ),
    );

    if (confirmed == true) {
      final notifier = ref.read(shopProductsProvider.notifier);
      final success = await notifier.deleteProduct(product.id);

      if (success) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('商品已刪除')),
        );
      }
    }
  }

  Future<void> _updateStock(
      BuildContext context, ShopProduct product, int newStock) async {
    final notifier = ref.read(shopProductsProvider.notifier);
    final success = await notifier.updateStock(product.id, newStock);

    if (success) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('庫存已更新為 $newStock')),
      );
    }
  }

  Future<void> _updateStatus(
      BuildContext context, ShopProduct product, String newStatus) async {
    final notifier = ref.read(shopProductsProvider.notifier);
    final success = await notifier.updateStatus(product.id, newStatus);

    if (success) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('狀態已更新為 $newStatus')),
      );
    }
  }

  void _navigateToProductDetail(BuildContext context, ShopProduct product) {
    context.push('/shop-product-detail', extra: product);
  }
}
