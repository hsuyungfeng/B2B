import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:b2bc_mobile_app/features/location/providers/location_provider.dart';
import 'package:b2bc_mobile_app/core/providers/auth_provider.dart';
import 'package:b2bc_mobile_app/features/consumer/browse/providers/browse_provider.dart';
import 'package:b2bc_mobile_app/features/consumer/browse/models/product_with_distance.dart';
import 'package:b2bc_mobile_app/features/consumer/browse/presentation/widgets/product_card.dart';

/// 消費者瀏覽頁面
class ConsumerBrowsePage extends ConsumerStatefulWidget {
  const ConsumerBrowsePage({super.key});

  @override
  ConsumerState<ConsumerBrowsePage> createState() => _ConsumerBrowsePageState();
}

class _ConsumerBrowsePageState extends ConsumerState<ConsumerBrowsePage> {
  final TextEditingController _searchController = TextEditingController();
  String _selectedCategory = '全部';
  final List<String> _categories = [
    '全部',
    '生鮮食品',
    '生活用品',
    '飲料零食',
    '美妝保養',
    '家用電器',
  ];

  @override
  void initState() {
    super.initState();
    // 初始化位置服務和商品瀏覽
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _initializeServices();
    });
  }

  Future<void> _initializeServices() async {
    // 初始化位置服務
    final locationNotifier = ref.read(locationProvider.notifier);
    await locationNotifier.initialize();

    // 初始化商品瀏覽
    final browseNotifier = ref.read(browseProvider.notifier);
    await browseNotifier.initialize();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final locationState = ref.watch(locationProvider);
    final authState = ref.watch(authProvider);
    final browseState = ref.watch(browseProvider);
    final products = ref.watch(productsProvider);
    final isLoading = ref.watch(isLoadingProductsProvider);
    final browseError = ref.watch(browseErrorProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('附近團購商品'),
        actions: [
          IconButton(
            icon: const Icon(Icons.shopping_cart),
            onPressed: () {
              // TODO: 導航到購物車頁面
            },
          ),
          IconButton(
            icon: const Icon(Icons.person),
            onPressed: () {
              if (authState.isAuthenticated) {
                context.go('/profile');
              } else {
                context.go('/login');
              }
            },
          ),
        ],
      ),
      body: Column(
        children: [
          // 位置顯示
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            color: Colors.grey[100],
            child: Row(
              children: [
                const Icon(Icons.location_on, size: 16),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    locationState.currentPosition != null
                        ? '您的位置：${locationState.currentPosition!.latitude.toStringAsFixed(4)}, ${locationState.currentPosition!.longitude.toStringAsFixed(4)}'
                        : locationState.isLoading
                            ? '正在定位中...'
                            : locationState.error ?? '無法取得位置',
                    style: const TextStyle(fontSize: 14),
                  ),
                ),
                if (locationState.currentPosition != null)
                  Text(
                    '搜尋範圍：5km',
                    style: TextStyle(fontSize: 12, color: Colors.grey[600]),
                  ),
              ],
            ),
          ),

          // 搜尋欄
          Padding(
            padding: const EdgeInsets.all(16),
            child: TextField(
              controller: _searchController,
              decoration: InputDecoration(
                hintText: '搜尋商品名稱',
                prefixIcon: const Icon(Icons.search),
                suffixIcon: _searchController.text.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.clear),
                        onPressed: () {
                          _searchController.clear();
                          _onSearch('');
                        },
                      )
                    : null,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
              onChanged: (value) {
                if (value.isEmpty) {
                  _onSearch('');
                }
              },
              onSubmitted: _onSearch,
            ),
          ),

          // 類別篩選
          SizedBox(
            height: 50,
            child: ListView.builder(
              scrollDirection: Axis.horizontal,
              itemCount: _categories.length,
              itemBuilder: (context, index) {
                final category = _categories[index];
                final isSelected = _selectedCategory == category;
                return Padding(
                  padding: EdgeInsets.only(
                    left: index == 0 ? 16 : 8,
                    right: index == _categories.length - 1 ? 16 : 0,
                  ),
                  child: ChoiceChip(
                    label: Text(category),
                    selected: isSelected,
                    onSelected: (selected) {
                      if (selected) {
                        setState(() {
                          _selectedCategory = category;
                        });
                        _onCategorySelected(category == '全部' ? null : category);
                      }
                    },
                  ),
                );
              },
            ),
          ),

          // 錯誤顯示
          if (browseError != null)
            Container(
              padding: const EdgeInsets.all(16),
              color: Colors.red[50],
              child: Row(
                children: [
                  const Icon(Icons.error, color: Colors.red),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      browseError,
                      style: const TextStyle(color: Colors.red),
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close, size: 16),
                    onPressed: () {
                      ref.read(browseProvider.notifier).clearError();
                    },
                  ),
                ],
              ),
            ),

          // 商品列表
          Expanded(
            child: RefreshIndicator(
              onRefresh: () async {
                await ref.read(browseProvider.notifier).refresh();
              },
              child: _buildProductList(products, isLoading, browseState),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildProductList(
    List<ProductWithDistance> products,
    bool isLoading,
    BrowseState browseState,
  ) {
    if (isLoading && products.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }

    if (products.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.search_off, size: 64, color: Colors.grey),
            const SizedBox(height: 16),
            const Text(
              '附近 5km 內沒有找到商品',
              style: TextStyle(fontSize: 16, color: Colors.grey),
            ),
            const SizedBox(height: 8),
            TextButton(
              onPressed: () {
                ref.read(browseProvider.notifier).refresh();
              },
              child: const Text('重新整理'),
            ),
          ],
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: products.length + (browseState.hasMore ? 1 : 0),
      itemBuilder: (context, index) {
        if (index == products.length) {
          // 載入更多指示器
          return Padding(
            padding: const EdgeInsets.symmetric(vertical: 16),
            child: Center(
              child: isLoading
                  ? const CircularProgressIndicator()
                  : TextButton(
                      onPressed: () {
                        ref.read(browseProvider.notifier).loadMore();
                      },
                      child: const Text('載入更多商品'),
                    ),
            ),
          );
        }

        final product = products[index];
        return ProductCard(
          productWithDistance: product,
          onTap: () {
            _onProductTap(product);
          },
        );
      },
    );
  }

  void _onSearch(String query) {
    ref.read(browseProvider.notifier).search(query);
  }

  void _onCategorySelected(String? category) {
    ref.read(browseProvider.notifier).filterByCategory(category);
  }

  void _onProductTap(ProductWithDistance product) {
    // TODO: 導航到商品詳情頁面
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(product.product.title),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('價格: \$${product.product.retailPrice.toStringAsFixed(2)}'),
            if (product.distance != null)
              Text('距離: ${product.formattedDistance}'),
            if (product.product.description != null)
              Text('描述: ${product.product.description!}'),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('關閉'),
          ),
          ElevatedButton(
            onPressed: () {
              // TODO: 加入購物車
              Navigator.pop(context);
            },
            child: const Text('加入購物車'),
          ),
        ],
      ),
    );
  }
}
