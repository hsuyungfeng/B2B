import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:shared_lib/shared_lib.dart';

import '../../data/b2b_orders_provider.dart';

class B2BOrdersListPage extends ConsumerStatefulWidget {
  const B2BOrdersListPage({super.key});

  @override
  ConsumerState<B2BOrdersListPage> createState() => _B2BOrdersListPageState();
}

class _B2BOrdersListPageState extends ConsumerState<B2BOrdersListPage> {
  String _selectedStatus = '全部'; // 全部、待處理、已確認、已結標、已取消
  final _searchController = TextEditingController();
  bool _isSearching = false;

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final ordersAsync = ref.watch(_getOrdersProvider);

    return Scaffold(
      appBar: AppBar(
        title: _isSearching
            ? TextField(
                controller: _searchController,
                autofocus: true,
                style: const TextStyle(color: Colors.white),
                decoration: const InputDecoration(
                  hintText: '搜尋訂單...',
                  hintStyle: TextStyle(color: Colors.white70),
                  border: InputBorder.none,
                ),
                onSubmitted: (query) {
                  // TODO: 實作搜尋功能
                },
              )
            : const Text('訂單管理'),
        actions: [
          IconButton(
            icon: Icon(_isSearching ? Icons.close : Icons.search),
            onPressed: () {
              setState(() {
                _isSearching = !_isSearching;
                if (!_isSearching) {
                  _searchController.clear();
                }
              });
            },
          ),
          PopupMenuButton<String>(
            onSelected: (value) {
              setState(() {
                _selectedStatus = value;
              });
            },
            itemBuilder: (context) => [
              const PopupMenuItem(
                value: '全部',
                child: Text('全部訂單'),
              ),
              const PopupMenuItem(
                value: 'pending',
                child: Text('待處理'),
              ),
              const PopupMenuItem(
                value: 'confirmed',
                child: Text('已確認'),
              ),
              const PopupMenuItem(
                value: 'completed',
                child: Text('已結標'),
              ),
              const PopupMenuItem(
                value: 'cancelled',
                child: Text('已取消'),
              ),
            ],
            icon: const Icon(Icons.filter_list),
          ),
        ],
      ),
      body: _buildBody(ordersAsync),
    );
  }

  /// 根據選擇的狀態取得對應的 Provider
  ProviderListenable<AsyncValue<List<B2BOrder>>> get _getOrdersProvider {
    switch (_selectedStatus) {
      case 'pending':
        return pendingB2BOrdersProvider;
      case 'confirmed':
        return confirmedB2BOrdersProvider;
      case 'completed':
        return completedB2BOrdersProvider;
      case '全部':
      default:
        return b2bOrdersProvider(null);
    }
  }

  Widget _buildBody(AsyncValue<List<B2BOrder>> ordersAsync) {
    return ordersAsync.when(
      data: (orders) {
        if (orders.isEmpty) {
          return const Center(
            child: Text('暫無訂單'),
          );
        }

        return ListView.builder(
          itemCount: orders.length,
          itemBuilder: (context, index) {
            final order = orders[index];
            return _buildOrderCard(order);
          },
        );
      },
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (error, stackTrace) => Center(
        child: Text('載入失敗: $error'),
      ),
    );
  }

  Widget _buildOrderCard(B2BOrder order) {
    final dateFormat = DateFormat('yyyy-MM-dd HH:mm');
    final statusText = _getStatusText(order.status);
    final statusColor = _getStatusColor(order.status);

    return Card(
      margin: const EdgeInsets.all(8.0),
      child: Padding(
        padding: const EdgeInsets.all(12.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  '訂單編號: ${order.id.substring(0, 8)}...',
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8.0,
                    vertical: 4.0,
                  ),
                  decoration: BoxDecoration(
                    color: statusColor.withOpacity(0.2),
                    borderRadius: BorderRadius.circular(12.0),
                  ),
                  child: Text(
                    statusText,
                    style: TextStyle(
                      color: statusColor,
                      fontSize: 12,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text('團購主: ${order.leaderName ?? order.leaderId}'),
            const SizedBox(height: 4),
            Text('商品編號: ${order.productId}'),
            const SizedBox(height: 4),
            Text('數量: ${order.quantity}'),
            const SizedBox(height: 4),
            Text('訂單金額: \$${order.totalAmount.toStringAsFixed(2)}'),
            const SizedBox(height: 4),
            Text('下單時間: ${dateFormat.format(order.createdAt)}'),
            const SizedBox(height: 12),
            if (order.status == 'pending' || order.status == 'confirmed')
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  if (order.status == 'pending')
                    ElevatedButton(
                      onPressed: () => _updateOrderStatus(order, 'confirmed'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.green,
                      ),
                      child: const Text('確認訂單'),
                    ),
                  const SizedBox(width: 8),
                  if (order.status == 'confirmed')
                    ElevatedButton(
                      onPressed: () => _updateOrderStatus(order, 'completed'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.blue,
                      ),
                      child: const Text('標記完成'),
                    ),
                  const SizedBox(width: 8),
                  ElevatedButton(
                    onPressed: () => _updateOrderStatus(order, 'cancelled'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.red,
                    ),
                    child: const Text('取消訂單'),
                  ),
                ],
              ),
          ],
        ),
      ),
    );
  }

  String _getStatusText(String status) {
    switch (status) {
      case 'pending':
        return '待處理';
      case 'confirmed':
        return '已確認';
      case 'completed':
        return '已結標';
      case 'cancelled':
        return '已取消';
      default:
        return status;
    }
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'pending':
        return Colors.orange;
      case 'confirmed':
        return Colors.green;
      case 'completed':
        return Colors.blue;
      case 'cancelled':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }

  Future<void> _updateOrderStatus(B2BOrder order, String newStatus) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('確認操作'),
        content: Text('確定要將訂單狀態變更為「${_getStatusText(newStatus)}」嗎？'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text('取消'),
          ),
          TextButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: const Text('確定'),
          ),
        ],
      ),
    );

    if (confirmed == true) {
      try {
        final success = await ref.read(updateOrderStatusProvider(
          {'order_id': order.id, 'status': newStatus},
        ).future);

        if (success && mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text('訂單狀態已更新為「${_getStatusText(newStatus)}」'),
              backgroundColor: Colors.green,
            ),
          );
          // 刷新相關的訂單 Provider
          ref.invalidate(b2bOrdersProvider(null));
          ref.invalidate(pendingB2BOrdersProvider);
          ref.invalidate(confirmedB2BOrdersProvider);
          ref.invalidate(completedB2BOrdersProvider);
          ref.invalidate(b2bOrdersStatsProvider);
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('更新失敗，請稍後再試'),
              backgroundColor: Colors.red,
            ),
          );
        }
      } catch (e) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('更新失敗: $e'),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }
}
