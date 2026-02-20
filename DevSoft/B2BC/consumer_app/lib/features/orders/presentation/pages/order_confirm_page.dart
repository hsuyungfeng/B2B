import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/providers/core_providers.dart';

class OrderConfirmPage extends ConsumerStatefulWidget {
  const OrderConfirmPage({super.key});

  @override
  ConsumerState<OrderConfirmPage> createState() => _OrderConfirmPageState();
}

class _OrderConfirmPageState extends ConsumerState<OrderConfirmPage> {
  String _selectedPaymentMethod = 'credit_card';
  final List<String> _paymentMethods = [
    'credit_card',
    'line_pay',
    'apple_pay',
    'cash_on_delivery',
  ];

  final Map<String, String> _paymentMethodLabels = {
    'credit_card': '信用卡',
    'line_pay': 'LINE Pay',
    'apple_pay': 'Apple Pay',
    'cash_on_delivery': '貨到付款',
  };

  final Map<String, IconData> _paymentMethodIcons = {
    'credit_card': Icons.credit_card,
    'line_pay': Icons.payment,
    'apple_pay': Icons.apple,
    'cash_on_delivery': Icons.money,
  };

  @override
  Widget build(BuildContext context) {
    final cartState = ref.watch(cartProvider);
    final authState = ref.watch(authProvider);

    if (cartState.items.isEmpty) {
      return Scaffold(
        appBar: AppBar(
          title: const Text('確認訂單'),
          leading: IconButton(
            icon: const Icon(Icons.arrow_back),
            onPressed: () => context.pop(),
          ),
        ),
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.shopping_cart_outlined,
                  size: 80, color: Colors.grey),
              const SizedBox(height: 20),
              const Text(
                '購物車是空的',
                style: TextStyle(fontSize: 18, color: Colors.grey),
              ),
              const SizedBox(height: 20),
              ElevatedButton(
                onPressed: () => context.go('/'),
                child: const Text('返回首頁'),
              ),
            ],
          ),
        ),
      );
    }

    final subtotal = cartState.totalAmount;
    const shippingFee = 0.0; // 團購免運費
    const platformFee = 0.0; // 平台手續費
    final total = subtotal + shippingFee + platformFee;

    return Scaffold(
      appBar: AppBar(
        title: const Text('確認訂單'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 訂單商品列表
            const Text(
              '訂單商品',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 12),
            ...cartState.items.map((item) {
              return Container(
                margin: const EdgeInsets.only(bottom: 12),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: Colors.grey[50],
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Row(
                  children: [
                    // 商品圖片
                    Container(
                      width: 60,
                      height: 60,
                      decoration: BoxDecoration(
                        color: Colors.grey[200],
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: item.imageUrl != null
                          ? ClipRRect(
                              borderRadius: BorderRadius.circular(8),
                              child: Image.network(
                                item.imageUrl!,
                                fit: BoxFit.cover,
                              ),
                            )
                          : const Icon(Icons.image, color: Colors.grey),
                    ),
                    const SizedBox(width: 12),
                    // 商品資訊
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            item.productTitle,
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w500,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'NT\$${item.price.toStringAsFixed(0)}',
                            style: const TextStyle(
                              fontSize: 14,
                              color: Colors.red,
                            ),
                          ),
                        ],
                      ),
                    ),
                    // 數量
                    Text(
                      'x${item.quantity}',
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
              );
            }),

            const SizedBox(height: 24),

            // 收貨資訊
            const Text(
              '收貨資訊',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.grey[50],
                borderRadius: BorderRadius.circular(8),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.person, size: 20, color: Colors.grey),
                      const SizedBox(width: 8),
                      Text(
                        authState.isAuthenticated
                            ? '消費者 ${authState.userId?.substring(0, 8)}...'
                            : '訪客用戶',
                        style: const TextStyle(fontSize: 16),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      const Icon(Icons.phone, size: 20, color: Colors.grey),
                      const SizedBox(width: 8),
                      const Text(
                        '0912-345-678',
                        style: TextStyle(fontSize: 16),
                      ),
                      const Spacer(),
                      TextButton(
                        onPressed: () {
                          // TODO: 編輯聯絡資訊
                        },
                        child: const Text('編輯'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(Icons.location_on,
                          size: 20, color: Colors.grey),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              '取貨地點',
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '台北市信義區信義路五段7號\n（團購主指定地點）',
                              style: TextStyle(
                                fontSize: 14,
                                color: Colors.grey[600],
                              ),
                            ),
                          ],
                        ),
                      ),
                      TextButton(
                        onPressed: () {
                          // TODO: 選擇取貨地點
                        },
                        child: const Text('變更'),
                      ),
                    ],
                  ),
                ],
              ),
            ),

            const SizedBox(height: 24),

            // 付款方式
            const Text(
              '付款方式',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 12),
            Column(
              children: _paymentMethods.map((method) {
                return RadioListTile<String>(
                  value: method,
                  groupValue: _selectedPaymentMethod,
                  onChanged: (value) {
                    setState(() {
                      _selectedPaymentMethod = value!;
                    });
                  },
                  title: Row(
                    children: [
                      Icon(
                        _paymentMethodIcons[method],
                        color: Colors.blue,
                      ),
                      const SizedBox(width: 12),
                      Text(_paymentMethodLabels[method]!),
                    ],
                  ),
                  secondary: method == 'credit_card'
                      ? const Icon(Icons.verified, color: Colors.green)
                      : null,
                );
              }).toList(),
            ),

            const SizedBox(height: 24),

            // 訂單金額明細
            const Text(
              '訂單金額',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.grey[50],
                borderRadius: BorderRadius.circular(8),
              ),
              child: Column(
                children: [
                  _buildPriceRow('商品金額', subtotal),
                  _buildPriceRow('運費', shippingFee),
                  _buildPriceRow('平台手續費', platformFee),
                  const Divider(height: 24),
                  _buildPriceRow(
                    '總金額',
                    total,
                    isTotal: true,
                  ),
                ],
              ),
            ),

            const SizedBox(height: 32),

            // 注意事項
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.orange[50],
                borderRadius: BorderRadius.circular(8),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.info, color: Colors.orange),
                      const SizedBox(width: 8),
                      const Text(
                        '注意事項',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                          color: Colors.orange,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    '• 團購商品將在結標後統一發貨\n'
                    '• 取貨時間和地點將由團購主通知\n'
                    '• 如需取消訂單，請在結標前聯繫團購主\n'
                    '• 商品價格可能因階梯定價而調整，差價將退回購物金',
                    style: TextStyle(
                      fontSize: 14,
                      color: Color(0xFFD84315), // Colors.orange[800] 的十六進位值
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 32),
          ],
        ),
      ),
      bottomSheet: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Colors.white,
          border: Border(top: BorderSide(color: Colors.grey[200]!)),
        ),
        child: Row(
          children: [
            // 總金額
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    '總金額',
                    style: TextStyle(
                      fontSize: 14,
                      color: Colors.grey,
                    ),
                  ),
                  Text(
                    'NT\$${total.toStringAsFixed(0)}',
                    style: const TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.bold,
                      color: Colors.red,
                    ),
                  ),
                ],
              ),
            ),
            // 提交訂單按鈕
            Expanded(
              child: ElevatedButton(
                onPressed: () {
                  _submitOrder(context);
                },
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  backgroundColor: Colors.green,
                ),
                child: const Text(
                  '提交訂單',
                  style: TextStyle(fontSize: 16),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPriceRow(String label, double amount, {bool isTotal = false}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: isTotal ? 18 : 16,
              fontWeight: isTotal ? FontWeight.bold : FontWeight.normal,
            ),
          ),
          Text(
            'NT\$${amount.toStringAsFixed(0)}',
            style: TextStyle(
              fontSize: isTotal ? 20 : 16,
              fontWeight: isTotal ? FontWeight.bold : FontWeight.normal,
              color: isTotal ? Colors.red : Colors.black,
            ),
          ),
        ],
      ),
    );
  }

  void _submitOrder(BuildContext context) {
    // TODO: 實作提交訂單邏輯

    // 顯示成功訊息
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('訂單提交成功！'),
        backgroundColor: Colors.green,
        duration: Duration(seconds: 2),
      ),
    );

    // 清空購物車
    ref.read(cartProvider.notifier).clearCart();

    // 導航到我的訂單頁面
    Future.delayed(const Duration(seconds: 1), () {
      context.go('/orders');
    });
  }
}
