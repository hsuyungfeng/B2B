import 'package:flutter/material.dart';
import 'package:b2bc_mobile_app/features/consumer/browse/models/product_with_distance.dart';

/// 商品卡片元件
class ProductCard extends StatelessWidget {
  final ProductWithDistance productWithDistance;
  final VoidCallback? onTap;

  const ProductCard({super.key, required this.productWithDistance, this.onTap});

  @override
  Widget build(BuildContext context) {
    final product = productWithDistance.product;

    return Card(
      margin: const EdgeInsets.only(bottom: 16),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(8),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // 商品名稱和價格
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Text(
                      product.title,
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  Text(
                    '\$${product.retailPrice.toStringAsFixed(2)}',
                    style: const TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.bold,
                      color: Colors.green,
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 8),

              // 商品描述
              if (product.description != null &&
                  product.description!.isNotEmpty)
                Text(
                  product.description!,
                  style: const TextStyle(fontSize: 14, color: Colors.grey),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),

              const SizedBox(height: 12),

              // 距離和庫存資訊
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  // 距離資訊
                  Row(
                    children: [
                      const Icon(
                        Icons.location_on,
                        size: 16,
                        color: Colors.blue,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        productWithDistance.formattedDistance,
                        style: const TextStyle(
                          fontSize: 14,
                          color: Colors.blue,
                        ),
                      ),
                    ],
                  ),

                  // 庫存資訊
                  Row(
                    children: [
                      const Icon(
                        Icons.inventory,
                        size: 16,
                        color: Colors.orange,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        '庫存: ${product.remainingQuantity ?? 0}',
                        style: const TextStyle(
                          fontSize: 14,
                          color: Colors.orange,
                        ),
                      ),
                    ],
                  ),
                ],
              ),

              const SizedBox(height: 12),

              // 團購主資訊
              if (product.leaderName != null)
                Row(
                  children: [
                    const Icon(Icons.person, size: 16, color: Colors.purple),
                    const SizedBox(width: 4),
                    Text(
                      '團購主: ${product.leaderName!}',
                      style: const TextStyle(
                        fontSize: 14,
                        color: Colors.purple,
                      ),
                    ),
                  ],
                ),

              const SizedBox(height: 12),

              // 加入購物車按鈕
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: () {
                    // TODO: 加入購物車功能
                    if (onTap != null) {
                      onTap!();
                    }
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.green,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),
                  child: const Text('加入購物車'),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
