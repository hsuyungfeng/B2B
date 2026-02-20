import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';

import '../../data/b2b_products_provider.dart';
import 'package:shared_lib/models/b2b_product.dart';
import 'package:shared_lib/models/price_tier.dart';

class B2BProductDetailPage extends ConsumerWidget {
  final String productId;

  const B2BProductDetailPage({
    super.key,
    required this.productId,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final productAsync = ref.watch(b2bProductDetailProvider(productId));
    final priceTiersAsync = ref.watch(b2bPriceTiersProvider(productId));

    return Scaffold(
      appBar: AppBar(
        title: const Text('商品詳情'),
        actions: [
          IconButton(
            icon: const Icon(Icons.edit),
            onPressed: () {
              context.push('/supplier/products/$productId/edit');
            },
          ),
        ],
      ),
      body: productAsync.when(
        data: (product) => _buildProductDetail(product, priceTiersAsync),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, stack) => Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 64, color: Colors.red),
              const SizedBox(height: 16),
              Text('載入失敗: $error'),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () {
                  ref.invalidate(b2bProductDetailProvider(productId));
                },
                child: const Text('重試'),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildProductDetail(
    B2BProduct product,
    AsyncValue<List<PriceTier>> priceTiersAsync,
  ) {
    final currencyFormat = NumberFormat.currency(
      locale: 'zh_TW',
      symbol: 'NT\$',
      decimalDigits: 0,
    );

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // 商品圖片
          _buildProductImages(product),
          const SizedBox(height: 24),

          // 商品基本資訊
          _buildProductInfo(product, currencyFormat),
          const SizedBox(height: 24),

          // 商品狀態
          _buildProductStatus(product),
          const SizedBox(height: 24),

          // 價格階梯
          _buildPriceTiers(priceTiersAsync, currencyFormat),
          const SizedBox(height: 24),

          // 銷售時間
          _buildSalesTime(product),
          const SizedBox(height: 24),

          // 操作按鈕
          _buildActionButtons(product),
        ],
      ),
    );
  }

  Widget _buildProductImages(B2BProduct product) {
    if (product.images.isEmpty) {
      return Container(
        width: double.infinity,
        height: 200,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(12),
          color: Colors.grey[200],
        ),
        child: const Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.image_not_supported, size: 64, color: Colors.grey),
            SizedBox(height: 8),
            Text('無商品圖片'),
          ],
        ),
      );
    }

    return SizedBox(
      height: 300,
      child: PageView.builder(
        itemCount: product.images.length,
        itemBuilder: (context, index) {
          return Padding(
            padding: const EdgeInsets.symmetric(horizontal: 8),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(12),
              child: Image.network(
                product.images[index],
                fit: BoxFit.cover,
                errorBuilder: (context, error, stackTrace) => Container(
                  color: Colors.grey[200],
                  child: const Icon(Icons.broken_image),
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildProductInfo(B2BProduct product, NumberFormat currencyFormat) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          product.title,
          style: const TextStyle(
            fontSize: 24,
            fontWeight: FontWeight.bold,
          ),
        ),
        const SizedBox(height: 8),
        if (product.description != null && product.description!.isNotEmpty)
          Text(
            product.description!,
            style: TextStyle(
              fontSize: 16,
              color: Colors.grey[700],
              height: 1.5,
            ),
          ),
        const SizedBox(height: 16),
        Row(
          children: [
            _buildInfoItem(
              icon: Icons.attach_money,
              label: '基礎價格',
              value: currencyFormat.format(product.basePrice),
            ),
            const SizedBox(width: 24),
            _buildInfoItem(
              icon: Icons.inventory,
              label: '總容量',
              value: '${product.capacity} 件',
            ),
            const SizedBox(width: 24),
            _buildInfoItem(
              icon: Icons.shopping_cart,
              label: '已售出',
              value: '${product.totalOrdered} 件',
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildInfoItem({
    required IconData icon,
    required String label,
    required String value,
  }) {
    return Column(
      children: [
        Icon(icon, size: 32, color: Colors.blue),
        const SizedBox(height: 4),
        Text(
          label,
          style: const TextStyle(
            fontSize: 12,
            color: Colors.grey,
          ),
        ),
        const SizedBox(height: 2),
        Text(
          value,
          style: const TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.bold,
          ),
        ),
      ],
    );
  }

  Widget _buildProductStatus(B2BProduct product) {
    Color statusColor;
    String statusText;

    switch (product.status) {
      case 'active':
        statusColor = Colors.green;
        statusText = '上架中';
        break;
      case 'draft':
        statusColor = Colors.orange;
        statusText = '草稿';
        break;
      case 'paused':
        statusColor = Colors.amber;
        statusText = '暫停銷售';
        break;
      case 'closed':
        statusColor = Colors.red;
        statusText = '已下架';
        break;
      default:
        statusColor = Colors.grey;
        statusText = '未知';
    }

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          children: [
            Container(
              width: 12,
              height: 12,
              decoration: BoxDecoration(
                color: statusColor,
                shape: BoxShape.circle,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    '商品狀態',
                    style: TextStyle(
                      fontSize: 14,
                      color: Colors.grey,
                    ),
                  ),
                  Text(
                    statusText,
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                      color: statusColor,
                    ),
                  ),
                ],
              ),
            ),
            if (product.status == 'active')
              ElevatedButton(
                onPressed: () {
                  // TODO: 暫停銷售功能
                },
                child: const Text('暫停銷售'),
              )
            else if (product.status == 'paused')
              ElevatedButton(
                onPressed: () {
                  // TODO: 恢復銷售功能
                },
                child: const Text('恢復銷售'),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildPriceTiers(
    AsyncValue<List<PriceTier>> priceTiersAsync,
    NumberFormat currencyFormat,
  ) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Row(
              children: [
                Icon(Icons.price_change, color: Colors.blue),
                SizedBox(width: 8),
                Text(
                  '價格階梯',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            priceTiersAsync.when(
              data: (priceTiers) {
                if (priceTiers.isEmpty) {
                  return const Center(
                    child: Column(
                      children: [
                        Icon(Icons.price_check, size: 48, color: Colors.grey),
                        SizedBox(height: 8),
                        Text('尚未設定價格階梯'),
                      ],
                    ),
                  );
                }

                return Column(
                  children: [
                    for (final tier in priceTiers)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 8),
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(
                                '${tier.minQuantity} 件以上',
                                style: const TextStyle(fontSize: 16),
                              ),
                            ),
                            Text(
                              currencyFormat.format(tier.tierPrice),
                              style: const TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                                color: Colors.green,
                              ),
                            ),
                          ],
                        ),
                      ),
                  ],
                );
              },
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (error, stack) => Text('載入失敗: $error'),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSalesTime(B2BProduct product) {
    final dateFormat = DateFormat('yyyy/MM/dd HH:mm');

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Row(
              children: [
                Icon(Icons.access_time, color: Colors.blue),
                SizedBox(width: 8),
                Text(
                  '銷售時間',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        '開始時間',
                        style: TextStyle(
                          fontSize: 14,
                          color: Colors.grey,
                        ),
                      ),
                      Text(
                        dateFormat.format(product.timeStart),
                        style: const TextStyle(fontSize: 16),
                      ),
                    ],
                  ),
                ),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        '結束時間',
                        style: TextStyle(
                          fontSize: 14,
                          color: Colors.grey,
                        ),
                      ),
                      Text(
                        dateFormat.format(product.timeEnd),
                        style: const TextStyle(fontSize: 16),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildActionButtons(B2BProduct product) {
    return Row(
      children: [
        Expanded(
          child: ElevatedButton.icon(
            onPressed: () {
              // TODO: 編輯商品功能
            },
            icon: const Icon(Icons.edit),
            label: const Text('編輯商品'),
            style: ElevatedButton.styleFrom(
              padding: const EdgeInsets.symmetric(vertical: 16),
            ),
          ),
        ),
        const SizedBox(width: 16),
        Expanded(
          child: OutlinedButton.icon(
            onPressed: () {
              // TODO: 複製商品功能
            },
            icon: const Icon(Icons.content_copy),
            label: const Text('複製商品'),
            style: OutlinedButton.styleFrom(
              padding: const EdgeInsets.symmetric(vertical: 16),
            ),
          ),
        ),
      ],
    );
  }
}
