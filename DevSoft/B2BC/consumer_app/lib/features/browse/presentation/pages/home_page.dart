import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/providers/core_providers.dart';
import '../../providers/browse_provider.dart';
import '../widgets/product_card.dart';

class HomePage extends ConsumerStatefulWidget {
  const HomePage({super.key});

  @override
  ConsumerState<HomePage> createState() => _HomePageState();
}

class _HomePageState extends ConsumerState<HomePage> {
  final TextEditingController _searchController = TextEditingController();
  String _selectedCategory = '全部';
  final List<String> _categories = [
    '全部',
    '生鮮食品',
    '生活用品',
    '飲料零食',
    '美妝保養',
    '家用電器'
  ];

  @override
  void initState() {
    super.initState();
    // 位置服務已在 main.dart 中初始化
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final locationState = ref.watch(locationServiceProvider);
    final cartState = ref.watch(cartProvider);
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
                    style: TextStyle(
                      fontSize: 12,
                      color: Colors.grey[600],
                    ),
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
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(25),
                ),
                contentPadding: const EdgeInsets.symmetric(horizontal: 20),
              ),
              onChanged: (value) {
                // TODO: 實作搜尋功能
              },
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
                    right: index == _categories.length - 1 ? 16 : 8,
                  ),
                  child: ChoiceChip(
                    label: Text(category),
                    selected: isSelected,
                    onSelected: (selected) {
                      setState(() {
                        _selectedCategory = category;
                      });
                      // TODO: 篩選商品
                    },
                  ),
                );
              },
            ),
          ),

          // 商品列表
          Expanded(
            child: RefreshIndicator(
              onRefresh: () async {
                final browseNotifier = ref.read(browseProvider.notifier);
                await browseNotifier.refresh();
              },
              child: _buildProductList(),
            ),
          ),
        ],
      ),
      floatingActionButton: cartState.items.isNotEmpty
          ? FloatingActionButton.extended(
              onPressed: () {
                // TODO: 導航到購物車結帳
              },
              icon: const Icon(Icons.shopping_cart_checkout),
              label: Text('結帳 (${cartState.totalItems})'),
            )
          : null,
    );
  }

  /// 建立商品列表
  Widget _buildProductList() {
    final products = ref.watch(productsProvider);
    final isLoading = ref.watch(isLoadingProductsProvider);
    final browseError = ref.watch(browseErrorProvider);
    final hasProducts = ref.watch(hasProductsProvider);

    if (isLoading && products.isEmpty) {
      return const Center(
        child: CircularProgressIndicator(),
      );
    }

    if (browseError != null) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.error_outline, size: 64, color: Colors.red),
            const SizedBox(height: 16),
            Text(
              browseError,
              style: const TextStyle(fontSize: 16, color: Colors.red),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () {
                ref.read(browseProvider.notifier).refresh();
              },
              child: const Text('重試'),
            ),
          ],
        ),
      );
    }

    if (!hasProducts) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.search_off, size: 64, color: Colors.grey),
            const SizedBox(height: 16),
            const Text(
              '附近 5km 範圍內沒有找到商品',
              style: TextStyle(fontSize: 16, color: Colors.grey),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              '請確認位置服務已開啟，或嘗試調整搜尋條件',
              style: TextStyle(fontSize: 14, color: Colors.grey[600]),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () {
                ref.read(browseProvider.notifier).refresh();
              },
              child: const Text('重新搜尋'),
            ),
          ],
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: products.length + (ref.watch(browseProvider).hasMore ? 1 : 0),
      itemBuilder: (context, index) {
        if (index >= products.length) {
          // 載入更多指示器
          WidgetsBinding.instance.addPostFrameCallback((_) {
            ref.read(browseProvider.notifier).loadMore();
          });
          return const Padding(
            padding: EdgeInsets.symmetric(vertical: 16),
            child: Center(
              child: CircularProgressIndicator(),
            ),
          );
        }

        final product = products[index];
        return Padding(
          padding: const EdgeInsets.only(bottom: 16),
          child: ProductCard(
            productId: product.id,
            title: product.title,
            description: product.description ?? '商品描述',
            price: product.price,
            originalPrice: product.basePrice,
            distance: product.distance,
            leaderName: product.leaderName ?? '團購主',
            imageUrl: product.images.isNotEmpty
                ? product.images.first
                : 'https://via.placeholder.com/150',
            onTap: () {
              context.go('/product/${product.id}');
            },
          ),
        );
      },
    );
  }
}
