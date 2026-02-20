import 'package:flutter/material.dart';

import '../models/base_product.dart';

class ProductCard extends StatelessWidget {
  final BaseProduct product;
  final VoidCallback? onTap;
  final Widget? image;
  final bool showPriceTier;
  final bool showStock;
  final bool showDiscount;

  const ProductCard({
    super.key,
    required this.product,
    this.onTap,
    this.image,
    this.showPriceTier = true,
    this.showStock = true,
    this.showDiscount = true,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Product Image
            Container(
              height: 150,
              width: double.infinity,
              decoration: BoxDecoration(
                color: Colors.grey.shade100,
                borderRadius:
                    const BorderRadius.vertical(top: Radius.circular(12)),
              ),
              child: image ?? _buildDefaultImage(),
            ),

            // Product Info
            Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Product Title
                  Text(
                    product.title,
                    style: const TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 14,
                    ),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),

                  const SizedBox(height: 8),

                  // Price Section
                  _buildPriceSection(context),

                  const SizedBox(height: 8),

                  // Stock & Status
                  if (showStock) _buildStockInfo(),

                  // Status Badge
                  if (showDiscount && product.isActive && !product.isClosed)
                    _buildStatusBadge(),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildDefaultImage() {
    return Center(
      child: Icon(
        Icons.shopping_bag,
        size: 60,
        color: Colors.grey.shade400,
      ),
    );
  }

  Widget _buildPriceSection(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Base Price
        Text(
          'NT\$${product.basePrice.toStringAsFixed(0)}',
          style: const TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.bold,
            color: Colors.red,
          ),
        ),

        // Progress Info
        Text(
          '已訂購 ${product.totalOrdered}/${product.capacity}',
          style: TextStyle(
            fontSize: 11,
            color: Colors.grey.shade600,
          ),
        ),

        // Remaining Time
        Text(
          product.remainingTimeText,
          style: TextStyle(
            fontSize: 11,
            color: product.isClosed ? Colors.red : Colors.green.shade700,
          ),
        ),
      ],
    );
  }

  Widget _buildStockInfo() {
    final isAvailable =
        product.isActive && !product.isClosed && !product.isFullyOrdered;
    final stockColor = isAvailable ? Colors.green : Colors.red;
    final stockText = isAvailable
        ? '可訂購'
        : product.isFullyOrdered
            ? '已售完'
            : product.isClosed
                ? '已結束'
                : '暫停中';

    return Row(
      children: [
        Container(
          width: 8,
          height: 8,
          decoration: BoxDecoration(
            color: stockColor,
            shape: BoxShape.circle,
          ),
        ),
        const SizedBox(width: 6),
        Text(
          stockText,
          style: TextStyle(
            fontSize: 11,
            color: stockColor,
          ),
        ),
      ],
    );
  }

  Widget _buildStatusBadge() {
    final badgeText = product.isFullyOrdered ? '售完' : '熱賣中';
    final badgeColor = product.isFullyOrdered ? Colors.grey : Colors.red;

    return Positioned(
      top: 8,
      left: 8,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
        decoration: BoxDecoration(
          color: badgeColor,
          borderRadius: BorderRadius.circular(4),
        ),
        child: Text(
          badgeText,
          style: const TextStyle(
            color: Colors.white,
            fontSize: 10,
            fontWeight: FontWeight.bold,
          ),
        ),
      ),
    );
  }
}
