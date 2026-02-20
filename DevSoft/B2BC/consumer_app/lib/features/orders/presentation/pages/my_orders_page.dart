import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

class MyOrdersPage extends ConsumerStatefulWidget {
  const MyOrdersPage({super.key});

  @override
  ConsumerState<MyOrdersPage> createState() => _MyOrdersPageState();
}

class _MyOrdersPageState extends ConsumerState<MyOrdersPage> {
  String _selectedFilter = 'all';
  final List<String> _filters = [
    'all',
    'pending',
    'processing',
    'shipped',
    'completed',
    'cancelled'
  ];

  final Map<String, String> _filterLabels = {
    'all': '全部',
    'pending': '待處理',
    'processing': '處理中',
    'shipped': '已出貨',
    'completed': '已完成',
    'cancelled': '已取消',
  };

  final Map<String, Color> _statusColors = {
    'pending': Colors.orange,
    'processing': Colors.blue,
    'shipped': Colors.purple,
    'completed': Colors.green,
    'cancelled': Colors.red,
  };

  final Map<String, IconData> _statusIcons = {
    'pending': Icons.pending,
    'processing': Icons.autorenew,
    'shipped': Icons.local_shipping,
    'completed': Icons.check_circle,
    'cancelled': Icons.cancel,
  };

  // 模擬訂單數據
  final List<Map<String, dynamic>> _mockOrders = [
    {
      'id': 'ORD-20250216-001',
      'productName': '優質有機蔬菜禮盒',
      'productImage': 'https://via.placeholder.com/100',
      'quantity': 2,
      'price': 598.0,
      'status': 'pending',
      'orderDate': '2025-02-16 10:30',
      'estimatedDelivery': '2025-02-20',
      'leaderName': '陽光農場團購主',
      'pickupLocation': '台北市信義區信義路五段7號',
    },
    {
      'id': 'ORD-20250215-002',
      'productName': '新鮮水果組合',
      'productImage': 'https://via.placeholder.com/100/FF5733',
      'quantity': 1,
      'price': 350.0,
      'status': 'processing',
      'orderDate': '2025-02-15 14:20',
      'estimatedDelivery': '2025-02-19',
      'leaderName': '快樂廚房團購主',
      'pickupLocation': '台北市大安區忠孝東路四段',
    },
    {
      'id': 'ORD-20250214-003',
      'productName': '有機雞蛋 (30顆)',
      'productImage': 'https://via.placeholder.com/100/33FF57',
      'quantity': 3,
      'price': 450.0,
      'status': 'shipped',
      'orderDate': '2025-02-14 09:15',
      'estimatedDelivery': '2025-02-18',
      'leaderName': '健康生活團購主',
      'pickupLocation': '台北市中山區南京東路三段',
    },
    {
      'id': 'ORD-20250213-004',
      'productName': '進口橄欖油',
      'productImage': 'https://via.placeholder.com/100/3357FF',
      'quantity': 1,
      'price': 680.0,
      'status': 'completed',
      'orderDate': '2025-02-13 16:45',
      'estimatedDelivery': '2025-02-17',
      'leaderName': '優質選品團購主',
      'pickupLocation': '台北市松山區八德路四段',
      'pickupDate': '2025-02-17 14:30',
    },
    {
      'id': 'ORD-20250212-005',
      'productName': '手工餅乾禮盒',
      'productImage': 'https://via.placeholder.com/100/FF33A1',
      'quantity': 2,
      'price': 520.0,
      'status': 'cancelled',
      'orderDate': '2025-02-12 11:10',
      'cancelledDate': '2025-02-13',
      'leaderName': '新鮮直送團購主',
      'cancelledReason': '商品缺貨',
    },
  ];

  List<Map<String, dynamic>> get _filteredOrders {
    if (_selectedFilter == 'all') {
      return _mockOrders;
    }
    return _mockOrders
        .where((order) => order['status'] == _selectedFilter)
        .toList();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('我的訂單'),
        actions: [
          IconButton(
            icon: const Icon(Icons.search),
            onPressed: () {
              // TODO: 搜尋訂單功能
            },
          ),
        ],
      ),
      body: Column(
        children: [
          // 篩選標籤
          SizedBox(
            height: 50,
            child: ListView.builder(
              scrollDirection: Axis.horizontal,
              itemCount: _filters.length,
              itemBuilder: (context, index) {
                final filter = _filters[index];
                final isSelected = _selectedFilter == filter;
                return Padding(
                  padding: EdgeInsets.only(
                    left: index == 0 ? 16 : 8,
                    right: index == _filters.length - 1 ? 16 : 8,
                  ),
                  child: ChoiceChip(
                    label: Text(_filterLabels[filter]!),
                    selected: isSelected,
                    onSelected: (selected) {
                      setState(() {
                        _selectedFilter = filter;
                      });
                    },
                  ),
                );
              },
            ),
          ),

          // 訂單列表
          Expanded(
            child: _filteredOrders.isEmpty
                ? Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Icon(Icons.receipt_long,
                            size: 80, color: Colors.grey),
                        const SizedBox(height: 20),
                        Text(
                          '沒有${_filterLabels[_selectedFilter]}的訂單',
                          style: const TextStyle(
                            fontSize: 18,
                            color: Colors.grey,
                          ),
                        ),
                        const SizedBox(height: 20),
                        ElevatedButton(
                          onPressed: () => context.go('/'),
                          child: const Text('去逛逛'),
                        ),
                      ],
                    ),
                  )
                : RefreshIndicator(
                    onRefresh: () async {
                      // TODO: 重新載入訂單
                      await Future.delayed(const Duration(seconds: 1));
                    },
                    child: ListView.builder(
                      padding: const EdgeInsets.all(16),
                      itemCount: _filteredOrders.length,
                      itemBuilder: (context, index) {
                        final order = _filteredOrders[index];
                        return _buildOrderCard(order, context);
                      },
                    ),
                  ),
          ),
        ],
      ),
    );
  }

  Widget _buildOrderCard(Map<String, dynamic> order, BuildContext context) {
    final status = order['status'] as String;
    final statusColor = _statusColors[status] ?? Colors.grey;
    final statusIcon = _statusIcons[status] ?? Icons.question_mark;

    return Card(
      elevation: 2,
      margin: const EdgeInsets.only(bottom: 16),
      child: InkWell(
        onTap: () {
          // TODO: 查看訂單詳情
          _showOrderDetail(order, context);
        },
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // 訂單標頭
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    '訂單編號: ${order['id']}',
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                    decoration: BoxDecoration(
                      color: statusColor.withOpacity(0.1),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: statusColor.withOpacity(0.3)),
                    ),
                    child: Row(
                      children: [
                        Icon(statusIcon, size: 14, color: statusColor),
                        const SizedBox(width: 4),
                        Text(
                          _filterLabels[status]!,
                          style: TextStyle(
                            fontSize: 12,
                            color: statusColor,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),

              // 商品資訊
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // 商品圖片
                  Container(
                    width: 80,
                    height: 80,
                    decoration: BoxDecoration(
                      color: Colors.grey[200],
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: Image.network(
                        order['productImage'] as String,
                        fit: BoxFit.cover,
                        errorBuilder: (context, error, stackTrace) {
                          return Container(
                            color: Colors.grey[200],
                            child: const Icon(Icons.image, color: Colors.grey),
                          );
                        },
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),

                  // 商品詳細資訊
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          order['productName'] as String,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w500,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        const SizedBox(height: 4),
                        Text(
                          '團購主: ${order['leaderName']}',
                          style: TextStyle(
                            fontSize: 14,
                            color: Colors.grey[600],
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          '數量: ${order['quantity']} 份',
                          style: TextStyle(
                            fontSize: 14,
                            color: Colors.grey[600],
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          'NT\$${order['price']}',
                          style: const TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                            color: Colors.red,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),

              // 訂單時間資訊
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: Colors.grey[50],
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.calendar_today,
                            size: 14, color: Colors.grey),
                        const SizedBox(width: 8),
                        Text(
                          '訂單時間: ${order['orderDate']}',
                          style: TextStyle(
                            fontSize: 12,
                            color: Colors.grey[600],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    if (order['estimatedDelivery'] != null)
                      Row(
                        children: [
                          const Icon(Icons.local_shipping,
                              size: 14, color: Colors.grey),
                          const SizedBox(width: 8),
                          Text(
                            '預計取貨: ${order['estimatedDelivery']}',
                            style: TextStyle(
                              fontSize: 12,
                              color: Colors.grey[600],
                            ),
                          ),
                        ],
                      ),
                    if (order['pickupLocation'] != null)
                      const SizedBox(height: 8),
                    if (order['pickupLocation'] != null)
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Icon(Icons.location_on,
                              size: 14, color: Colors.grey),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              '取貨地點: ${order['pickupLocation']}',
                              style: TextStyle(
                                fontSize: 12,
                                color: Colors.grey[600],
                              ),
                            ),
                          ),
                        ],
                      ),
                    if (order['cancelledReason'] != null)
                      const SizedBox(height: 8),
                    if (order['cancelledReason'] != null)
                      Row(
                        children: [
                          const Icon(Icons.info, size: 14, color: Colors.red),
                          const SizedBox(width: 8),
                          Text(
                            '取消原因: ${order['cancelledReason']}',
                            style: const TextStyle(
                              fontSize: 12,
                              color: Colors.red,
                            ),
                          ),
                        ],
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 12),

              // 操作按鈕
              Row(
                children: [
                  if (status == 'pending')
                    Expanded(
                      child: OutlinedButton(
                        onPressed: () {
                          _cancelOrder(order['id'] as String, context);
                        },
                        style: OutlinedButton.styleFrom(
                          side: const BorderSide(color: Colors.red),
                        ),
                        child: const Text(
                          '取消訂單',
                          style: TextStyle(color: Colors.red),
                        ),
                      ),
                    ),
                  if (status == 'pending') const SizedBox(width: 12),
                  if (status == 'shipped' || status == 'completed')
                    Expanded(
                      child: OutlinedButton(
                        onPressed: () {
                          // TODO: 查看物流資訊
                        },
                        child: const Text('物流追蹤'),
                      ),
                    ),
                  if (status == 'shipped' || status == 'completed')
                    const SizedBox(width: 12),
                  if (status == 'completed')
                    Expanded(
                      child: ElevatedButton(
                        onPressed: () {
                          // TODO: 再次購買
                        },
                        child: const Text('再次購買'),
                      ),
                    ),
                  if (status == 'pending') const SizedBox(width: 12),
                  if (status == 'pending')
                    Expanded(
                      child: ElevatedButton(
                        onPressed: () {
                          // TODO: 立即付款
                        },
                        child: const Text('立即付款'),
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

  void _showOrderDetail(Map<String, dynamic> order, BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (context) {
        return Container(
          padding: const EdgeInsets.all(16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    '訂單詳情',
                    style: TextStyle(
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
              _buildDetailRow('訂單編號', order['id'] as String),
              _buildDetailRow('商品名稱', order['productName'] as String),
              _buildDetailRow('團購主', order['leaderName'] as String),
              _buildDetailRow('數量', '${order['quantity']} 份'),
              _buildDetailRow('金額', 'NT\$${order['price']}'),
              _buildDetailRow('訂單狀態', _filterLabels[order['status']]!),
              _buildDetailRow('下單時間', order['orderDate'] as String),
              if (order['estimatedDelivery'] != null)
                _buildDetailRow('預計取貨', order['estimatedDelivery'] as String),
              if (order['pickupLocation'] != null)
                _buildDetailRow('取貨地點', order['pickupLocation'] as String),
              if (order['pickupDate'] != null)
                _buildDetailRow('實際取貨', order['pickupDate'] as String),
              if (order['cancelledReason'] != null)
                _buildDetailRow('取消原因', order['cancelledReason'] as String),
              const SizedBox(height: 24),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: () => Navigator.pop(context),
                  child: const Text('關閉'),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildDetailRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 100,
            child: Text(
              '$label:',
              style: const TextStyle(
                fontWeight: FontWeight.bold,
                color: Colors.grey,
              ),
            ),
          ),
          Expanded(
            child: Text(value),
          ),
        ],
      ),
    );
  }

  void _cancelOrder(String orderId, BuildContext context) {
    showDialog(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text('取消訂單'),
          content: const Text('確定要取消這個訂單嗎？取消後將無法恢復。'),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('再考慮一下'),
            ),
            TextButton(
              onPressed: () {
                // TODO: 實作取消訂單邏輯
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('訂單已取消'),
                    backgroundColor: Colors.orange,
                  ),
                );
                Navigator.pop(context);
                setState(() {
                  // 更新訂單狀態為已取消
                  final orderIndex =
                      _mockOrders.indexWhere((order) => order['id'] == orderId);
                  if (orderIndex != -1) {
                    _mockOrders[orderIndex]['status'] = 'cancelled';
                    _mockOrders[orderIndex]['cancelledDate'] = '2025-02-16';
                    _mockOrders[orderIndex]['cancelledReason'] = '用戶取消';
                  }
                });
              },
              child: const Text('確定取消', style: TextStyle(color: Colors.red)),
            ),
          ],
        );
      },
    );
  }
}
