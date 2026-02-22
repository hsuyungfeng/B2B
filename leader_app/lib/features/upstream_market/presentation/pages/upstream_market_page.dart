import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_lib/shared_lib.dart';

import '../../providers/upstream_products_provider.dart';

class UpstreamMarketPage extends ConsumerStatefulWidget {
  const UpstreamMarketPage({super.key});

  @override
  ConsumerState<UpstreamMarketPage> createState() => _UpstreamMarketPageState();
}

class _UpstreamMarketPageState extends ConsumerState<UpstreamMarketPage> {
  final _searchController = TextEditingController();
  String? _selectedCategoryId;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(upstreamProductsProvider.notifier).loadProducts();
    });
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _handleSearch(String query) {
    ref.read(upstreamProductsProvider.notifier).searchProducts(query);
  }

  void _handleCategoryFilter(String? categoryId) {
    setState(() => _selectedCategoryId = categoryId);
    ref.read(upstreamProductsProvider.notifier).filterByCategory(categoryId);
  }

  void _showProductDetail(BuildContext context, B2BProduct product) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (context) => ProductDetailSheet(product: product),
    );
  }

  @override
  Widget build(BuildContext context) {
    final productsState = ref.watch(upstreamProductsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('上游選品商城'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () =>
                ref.read(upstreamProductsProvider.notifier).refresh(),
          ),
        ],
      ),
      body: Column(
        children: [
          // 搜尋欄
          Padding(
            padding: const EdgeInsets.all(16),
            child: TextField(
              controller: _searchController,
              decoration: InputDecoration(
                hintText: '搜尋商品...',
                prefixIcon: const Icon(Icons.search),
                suffixIcon: _searchController.text.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.clear),
                        onPressed: () {
                          _searchController.clear();
                          _handleSearch('');
                        },
                      )
                    : null,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              onChanged: _handleSearch,
            ),
          ),
          // 類別篩選
          _buildCategoryFilter(),
          // 商品列表
          Expanded(
            child: _buildProductList(productsState),
          ),
        ],
      ),
    );
  }

  Widget _buildCategoryFilter() {
    return FutureBuilder<List<Map<String, dynamic>>>(
      future: ref.read(upstreamProductsProvider.notifier).getCategories(),
      builder: (context, snapshot) {
        if (!snapshot.hasData) {
          return const SizedBox.shrink();
        }

        final categories = snapshot.data!;
        return SizedBox(
          height: 60,
          child: ListView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            children: [
              // 全部選項
              _buildCategoryChip(
                label: '全部',
                icon: Icons.all_inclusive,
                isSelected: _selectedCategoryId == null,
                onTap: () => _handleCategoryFilter(null),
              ),
              // 類別選項
              ...categories.map((category) => _buildCategoryChip(
                    label: category['name'],
                    icon: _getIcon(category['icon']),
                    isSelected: _selectedCategoryId == category['id'],
                    onTap: () => _handleCategoryFilter(category['id']),
                  )),
            ],
          ),
        );
      },
    );
  }

  Widget _buildCategoryChip({
    required String label,
    required IconData icon,
    required bool isSelected,
    required VoidCallback onTap,
  }) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: FilterChip(
        label: Text(label),
        avatar: Icon(icon, size: 16),
        selected: isSelected,
        onSelected: (_) => onTap(),
        backgroundColor: isSelected ? Colors.green[50] : null,
        selectedColor: Colors.green[100],
        checkmarkColor: Colors.green,
        labelStyle: TextStyle(
          color: isSelected ? Colors.green : null,
          fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
        ),
      ),
    );
  }

  IconData _getIcon(String iconName) {
    switch (iconName) {
      case 'fruits':
        return Icons.apple;
      case 'vegetables':
        return Icons.eco;
      case 'meat':
        return Icons.set_meal;
      case 'seafood':
        return Icons.water;
      case 'dairy':
        return Icons.local_drink;
      case 'bakery':
        return Icons.bakery_dining;
      default:
        return Icons.category;
    }
  }

  Widget _buildProductList(UpstreamProductsState state) {
    if (state.isLoading && state.products.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }

    if (state.error != null && state.products.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.error_outline, size: 64, color: Colors.grey),
            const SizedBox(height: 16),
            Text(
              state.error!,
              style: const TextStyle(color: Colors.grey),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () =>
                  ref.read(upstreamProductsProvider.notifier).refresh(),
              child: const Text('重試'),
            ),
          ],
        ),
      );
    }

    if (state.products.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.storefront_outlined, size: 64, color: Colors.grey),
            const SizedBox(height: 16),
            const Text(
              '暫無商品',
              style: TextStyle(fontSize: 18, color: Colors.grey),
            ),
            const SizedBox(height: 8),
            Text(
              state.searchQuery?.isNotEmpty == true
                  ? '找不到符合 "${state.searchQuery}" 的商品'
                  : '供應商尚未上架商品',
              style: const TextStyle(color: Colors.grey),
            ),
          ],
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: () => ref.read(upstreamProductsProvider.notifier).refresh(),
      child: GridView.builder(
        padding: const EdgeInsets.all(16),
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 2,
          crossAxisSpacing: 16,
          mainAxisSpacing: 16,
          childAspectRatio: 0.8,
        ),
        itemCount: state.products.length,
        itemBuilder: (context, index) {
          final product = state.products[index];
          return _buildProductCard(product);
        },
      ),
    );
  }

  Widget _buildProductCard(B2BProduct product) {
    final remaining = product.capacity - product.totalOrdered;
    final progress =
        product.capacity > 0 ? product.totalOrdered / product.capacity : 0;
    final isAvailable = remaining > 0 && product.status == 'active';

    return Card(
      child: InkWell(
        onTap: () => _showProductDetail(context, product),
        borderRadius: BorderRadius.circular(12),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // 商品圖片
              Container(
                height: 100,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(8),
                  color: Colors.grey[200],
                  image: product.images.isNotEmpty
                      ? DecorationImage(
                          image: NetworkImage(product.images.first),
                          fit: BoxFit.cover,
                        )
                      : null,
                ),
                child: product.images.isEmpty
                    ? const Center(
                        child: Icon(Icons.image, size: 40, color: Colors.grey),
                      )
                    : null,
              ),
              const SizedBox(height: 8),
              // 商品標題
              Text(
                product.title,
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 14,
                ),
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
              const SizedBox(height: 4),
              // 供應商
              if (product.supplierName != null)
                Text(
                  product.supplierName!,
                  style: TextStyle(
                    fontSize: 12,
                    color: Colors.grey[600],
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              const SizedBox(height: 8),
              // 價格
              Text(
                'NT\$ ${product.basePrice.toStringAsFixed(0)}',
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                  color: Colors.green,
                ),
              ),
              const SizedBox(height: 8),
              // 庫存進度
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  LinearProgressIndicator(
                    value: progress.toDouble(),
                    backgroundColor: Colors.grey[200],
                    color: isAvailable ? Colors.green : Colors.red,
                  ),
                  const SizedBox(height: 4),
                  Text(
                    '剩餘 $remaining / ${product.capacity}',
                    style: TextStyle(
                      fontSize: 10,
                      color: isAvailable ? Colors.green : Colors.red,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class ProductDetailSheet extends ConsumerStatefulWidget {
  final B2BProduct product;

  const ProductDetailSheet({super.key, required this.product});

  @override
  ConsumerState<ProductDetailSheet> createState() => _ProductDetailSheetState();
}

class _ProductDetailSheetState extends ConsumerState<ProductDetailSheet> {
  int _quantity = 1;
  final _notesController = TextEditingController();

  @override
  void dispose() {
    _notesController.dispose();
    super.dispose();
  }

  Future<void> _createGroupBuyOrder() async {
    try {
      await ref.read(upstreamProductsProvider.notifier).createGroupBuyOrder(
            productId: widget.product.id,
            quantity: _quantity,
            pickupLocation: '預設自取點',
            pickupDate: DateTime.now().add(const Duration(days: 3)),
            notes: _notesController.text,
          );

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('團購訂單已建立')),
        );
        Navigator.pop(context);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('建立失敗: $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final remaining = widget.product.capacity - widget.product.totalOrdered;
    final isAvailable = remaining > 0 && widget.product.status == 'active';

    return Container(
      padding: const EdgeInsets.all(24),
      decoration: const BoxDecoration(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        color: Colors.white,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // 標題與關閉按鈕
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                widget.product.title,
                style: const TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                ),
              ),
              IconButton(
                icon: const Icon(Icons.close),
                onPressed: () => Navigator.pop(context),
              ),
            ],
          ),
          const SizedBox(height: 16),
          // 商品圖片
          if (widget.product.images.isNotEmpty)
            Container(
              height: 200,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(12),
                image: DecorationImage(
                  image: NetworkImage(widget.product.images.first),
                  fit: BoxFit.cover,
                ),
              ),
            ),
          const SizedBox(height: 16),
          // 供應商資訊
          if (widget.product.supplierName != null)
            Row(
              children: [
                const Icon(Icons.store, size: 16, color: Colors.grey),
                const SizedBox(width: 8),
                Text(
                  widget.product.supplierName!,
                  style: const TextStyle(color: Colors.grey),
                ),
              ],
            ),
          const SizedBox(height: 16),
          // 商品描述
          if (widget.product.description != null)
            Text(
              widget.product.description!,
              style: const TextStyle(fontSize: 14),
            ),
          const SizedBox(height: 16),
          // 價格與庫存
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'NT\$ ${widget.product.basePrice.toStringAsFixed(0)}',
                style: const TextStyle(
                  fontSize: 24,
                  fontWeight: FontWeight.bold,
                  color: Colors.green,
                ),
              ),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                decoration: BoxDecoration(
                  color: isAvailable ? Colors.green[50] : Colors.red[50],
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(
                  isAvailable ? '剩餘 $remaining 件' : '已售完',
                  style: TextStyle(
                    color: isAvailable ? Colors.green : Colors.red,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 24),
          // 數量選擇
          const Text(
            '購買數量',
            style: TextStyle(fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              IconButton(
                icon: const Icon(Icons.remove),
                onPressed:
                    _quantity > 1 ? () => setState(() => _quantity--) : null,
              ),
              Container(
                width: 60,
                padding: const EdgeInsets.symmetric(vertical: 8),
                decoration: BoxDecoration(
                  border: Border.all(color: Colors.grey),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  _quantity.toString(),
                  textAlign: TextAlign.center,
                  style: const TextStyle(fontSize: 16),
                ),
              ),
              IconButton(
                icon: const Icon(Icons.add),
                onPressed: _quantity < remaining
                    ? () => setState(() => _quantity++)
                    : null,
              ),
              const Spacer(),
              Text(
                '總計: NT\$ ${(widget.product.basePrice * _quantity).toStringAsFixed(0)}',
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          // 備註
          TextField(
            controller: _notesController,
            decoration: const InputDecoration(
              labelText: '備註 (選填)',
              border: OutlineInputBorder(),
              hintText: '例如：特殊包裝要求、配送時間等',
            ),
            maxLines: 2,
          ),
          const SizedBox(height: 24),
          // 操作按鈕
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: () => Navigator.pop(context),
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                  ),
                  child: const Text('取消'),
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: ElevatedButton(
                  onPressed: isAvailable ? _createGroupBuyOrder : null,
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    backgroundColor: Colors.green,
                  ),
                  child:
                      const Text('建立團購', style: TextStyle(color: Colors.white)),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
