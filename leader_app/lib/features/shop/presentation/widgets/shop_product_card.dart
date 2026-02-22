import 'package:flutter/material.dart';

import '../../data/models/shop_product_model.dart';

class ShopProductCard extends StatelessWidget {
  final ShopProduct product;
  final VoidCallback onTap;
  final VoidCallback onEdit;
  final VoidCallback onDelete;
  final Function(int) onUpdateStock;
  final Function(String) onUpdateStatus;

  const ShopProductCard({
    super.key,
    required this.product,
    required this.onTap,
    required this.onEdit,
    required this.onDelete,
    required this.onUpdateStock,
    required this.onUpdateStatus,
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
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  _buildProductImage(),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          product.title,
                          style: const TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          product.description,
                          style: TextStyle(
                            fontSize: 14,
                            color: Colors.grey[600],
                          ),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                  PopupMenuButton(
                    itemBuilder: (context) => [
                      const PopupMenuItem(
                        value: 'edit',
                        child: Row(
                          children: [
                            Icon(Icons.edit, size: 20),
                            SizedBox(width: 8),
                            Text('編輯'),
                          ],
                        ),
                      ),
                      if (product.status == 'active')
                        const PopupMenuItem(
                          value: 'pause',
                          child: Row(
                            children: [
                              Icon(Icons.pause, size: 20),
                              SizedBox(width: 8),
                              Text('暫停銷售'),
                            ],
                          ),
                        ),
                      if (product.status == 'paused')
                        const PopupMenuItem(
                          value: 'activate',
                          child: Row(
                            children: [
                              Icon(Icons.play_arrow, size: 20),
                              SizedBox(width: 8),
                              Text('恢復銷售'),
                            ],
                          ),
                        ),
                      if (product.status != 'archived')
                        const PopupMenuItem(
                          value: 'archive',
                          child: Row(
                            children: [
                              Icon(Icons.archive, size: 20),
                              SizedBox(width: 8),
                              Text('封存'),
                            ],
                          ),
                        ),
                      if (product.status == 'archived')
                        const PopupMenuItem(
                          value: 'unarchive',
                          child: Row(
                            children: [
                              Icon(Icons.unarchive, size: 20),
                              SizedBox(width: 8),
                              Text('取消封存'),
                            ],
                          ),
                        ),
                      const PopupMenuItem(
                        value: 'delete',
                        child: Row(
                          children: [
                            Icon(Icons.delete, size: 20, color: Colors.red),
                            SizedBox(width: 8),
                            Text('刪除', style: TextStyle(color: Colors.red)),
                          ],
                        ),
                      ),
                    ],
                    onSelected: (value) {
                      switch (value) {
                        case 'edit':
                          onEdit();
                          break;
                        case 'pause':
                          onUpdateStatus('paused');
                          break;
                        case 'activate':
                          onUpdateStatus('active');
                          break;
                        case 'archive':
                          onUpdateStatus('archived');
                          break;
                        case 'unarchive':
                          onUpdateStatus('active');
                          break;
                        case 'delete':
                          onDelete();
                          break;
                      }
                    },
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  _buildStatusChip(),
                  const Spacer(),
                  _buildPriceInfo(),
                  const SizedBox(width: 16),
                  _buildStockInfo(),
                ],
              ),
              const SizedBox(height: 12),
              _buildSalesInfo(),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildProductImage() {
    if (product.images.isNotEmpty) {
      return ClipRRect(
        borderRadius: BorderRadius.circular(8),
        child: Image.network(
          product.images.first,
          width: 60,
          height: 60,
          fit: BoxFit.cover,
          errorBuilder: (context, error, stackTrace) => _buildDefaultImage(),
        ),
      );
    }
    return _buildDefaultImage();
  }

  Widget _buildDefaultImage() {
    return Container(
      width: 60,
      height: 60,
      decoration: BoxDecoration(
        color: Colors.blue[100],
        borderRadius: BorderRadius.circular(8),
      ),
      child: const Icon(
        Icons.shopping_bag,
        size: 32,
        color: Colors.blue,
      ),
    );
  }

  Widget _buildStatusChip() {
    Color chipColor;
    String statusText;

    switch (product.status) {
      case 'active':
        chipColor = Colors.green;
        statusText = '銷售中';
        break;
      case 'paused':
        chipColor = Colors.orange;
        statusText = '已暫停';
        break;
      case 'sold_out':
        chipColor = Colors.red;
        statusText = '已售完';
        break;
      case 'archived':
        chipColor = Colors.grey;
        statusText = '已封存';
        break;
      default:
        chipColor = Colors.blue;
        statusText = product.status;
    }

    return Chip(
      label: Text(
        statusText,
        style: const TextStyle(fontSize: 12, color: Colors.white),
      ),
      backgroundColor: chipColor,
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      visualDensity: VisualDensity.compact,
    );
  }

  Widget _buildPriceInfo() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        Row(
          children: [
            const Text(
              '進貨價: ',
              style: TextStyle(fontSize: 12, color: Colors.grey),
            ),
            Text(
              '\$${product.purchasePrice.toStringAsFixed(0)}',
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
            ),
          ],
        ),
        Row(
          children: [
            const Text(
              '零售價: ',
              style: TextStyle(fontSize: 12, color: Colors.grey),
            ),
            Text(
              '\$${product.retailPrice.toStringAsFixed(0)}',
              style: const TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.bold,
                color: Colors.green,
              ),
            ),
          ],
        ),
        Row(
          children: [
            const Text(
              '利潤率: ',
              style: TextStyle(fontSize: 12, color: Colors.grey),
            ),
            Text(
              '${product.profitRate.toStringAsFixed(1)}%',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.bold,
                color: product.profitRate > 0 ? Colors.green : Colors.red,
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildStockInfo() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        Row(
          children: [
            const Icon(Icons.inventory, size: 16, color: Colors.grey),
            const SizedBox(width: 4),
            Text(
              '庫存: ${product.availableStock}',
              style: TextStyle(
                fontSize: 12,
                color: product.availableStock < 10 ? Colors.red : Colors.grey,
                fontWeight: product.availableStock < 10
                    ? FontWeight.bold
                    : FontWeight.normal,
              ),
            ),
          ],
        ),
        Row(
          children: [
            const Icon(Icons.shopping_cart, size: 16, color: Colors.grey),
            const SizedBox(width: 4),
            Text(
              '已售: ${product.soldCount}',
              style: const TextStyle(fontSize: 12, color: Colors.grey),
            ),
          ],
        ),
        if (product.availableStock < 10)
          TextButton(
            onPressed: () => _showUpdateStockDialog(),
            style: TextButton.styleFrom(
              padding: EdgeInsets.zero,
              minimumSize: Size.zero,
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
            ),
            child: const Text(
              '補貨',
              style: TextStyle(fontSize: 12, color: Colors.blue),
            ),
          ),
      ],
    );
  }

  Widget _buildSalesInfo() {
    return Row(
      children: [
        Expanded(
          child: LinearProgressIndicator(
            value: product.stock > 0 ? product.soldCount / product.stock : 0,
            backgroundColor: Colors.grey[200],
            valueColor: AlwaysStoppedAnimation<Color>(
              product.soldCount / product.stock > 0.8
                  ? Colors.green
                  : Colors.blue,
            ),
          ),
        ),
        const SizedBox(width: 8),
        Text(
          '${((product.soldCount / product.stock) * 100).toStringAsFixed(1)}%',
          style: const TextStyle(fontSize: 12, color: Colors.grey),
        ),
      ],
    );
  }

  Future<void> _showUpdateStockDialog() async {
    // 這個功能需要在有 BuildContext 的地方實作
    // 暫時使用簡單的提示
    onUpdateStock(product.stock + 10);
  }
}
