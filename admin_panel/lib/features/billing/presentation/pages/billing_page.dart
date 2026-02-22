import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../providers/billing_provider.dart';

class BillingPage extends ConsumerWidget {
  const BillingPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final billingState = ref.watch(billingProvider);
    final billingNotifier = ref.read(billingProvider.notifier);

    // 載入初始數據
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (billingState.records.isEmpty && !billingState.isLoading) {
        billingNotifier.loadRecords(refresh: true);
      }
    });

    // 統計數據狀態
    final statisticsAsync = ref.watch(
      FutureProvider<Map<String, dynamic>>((ref) async {
        final notifier = ref.read(billingProvider.notifier);
        return await notifier.getStatistics();
      }),
    );

    return Scaffold(
      appBar: AppBar(
        title: const Text('帳單管理'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () {
              billingNotifier.loadRecords(refresh: true);
            },
          ),
        ],
      ),
      body: Column(
        children: [
          // 搜尋與篩選
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: Row(
              children: [
                Expanded(
                  child: SearchBar(
                    hintText: '搜尋用戶 ID、訂單編號...',
                    leading: const Icon(Icons.search),
                    onChanged: (value) {
                      // 防抖動搜尋
                      Future.delayed(const Duration(milliseconds: 500), () {
                        billingNotifier.searchRecords(value);
                      });
                    },
                  ),
                ),
                const SizedBox(width: 8),
                // 狀態篩選
                PopupMenuButton<BillingStatus?>(
                  icon: const Icon(Icons.filter_list),
                  itemBuilder: (context) => [
                    const PopupMenuItem(
                      value: null,
                      child: Text('全部狀態'),
                    ),
                    const PopupMenuItem<BillingStatus?>(
                      value: BillingStatus.pending,
                      child: Text('待付款'),
                    ),
                    const PopupMenuItem<BillingStatus?>(
                      value: BillingStatus.paid,
                      child: Text('已付款'),
                    ),
                    const PopupMenuItem<BillingStatus?>(
                      value: BillingStatus.overdue,
                      child: Text('逾期'),
                    ),
                  ],
                  onSelected: (status) {
                    billingNotifier.filterByStatus(status);
                  },
                ),
              ],
            ),
          ),
          // 統計卡片
          statisticsAsync.when(
            data: (stats) => Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16.0),
              child: Row(
                children: [
                  _buildStatCard(
                      '待收款',
                      '\$${stats['pending']?.toStringAsFixed(0) ?? '0'}',
                      Colors.orange),
                  const SizedBox(width: 8),
                  _buildStatCard(
                      '已收款',
                      '\$${stats['paid']?.toStringAsFixed(0) ?? '0'}',
                      Colors.green),
                  const SizedBox(width: 8),
                  _buildStatCard(
                      '逾期',
                      '\$${stats['overdue']?.toStringAsFixed(0) ?? '0'}',
                      Colors.red),
                ],
              ),
            ),
            loading: () => const Padding(
              padding: EdgeInsets.symmetric(horizontal: 16.0),
              child: LinearProgressIndicator(),
            ),
            error: (error, stack) => Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16.0),
              child: Text('統計數據載入失敗: $error'),
            ),
          ),
          const SizedBox(height: 16),
          // 帳單列表
          Expanded(
            child: _buildBillingList(billingState, billingNotifier),
          ),
        ],
      ),
    );
  }

  Widget _buildStatCard(String title, String value, Color color) {
    return Expanded(
      child: Card(
        color: color.withOpacity(0.1),
        child: Padding(
          padding: const EdgeInsets.all(12.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: TextStyle(
                  fontSize: 12,
                  color: color,
                  fontWeight: FontWeight.w500,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                value,
                style: const TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildBillingList(
      BillingState billingState, BillingNotifier billingNotifier) {
    // 顯示載入狀態
    if (billingState.isLoading && billingState.records.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }

    // 顯示錯誤
    if (billingState.error != null && billingState.records.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text('載入失敗: ${billingState.error}'),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () => billingNotifier.loadRecords(refresh: true),
              child: const Text('重試'),
            ),
          ],
        ),
      );
    }

    // 顯示空狀態
    if (billingState.records.isEmpty) {
      return const Center(
        child: Text('暫無帳單記錄'),
      );
    }

    return ListView.builder(
      itemCount: billingState.records.length + (billingState.hasMore ? 1 : 0),
      itemBuilder: (context, index) {
        // 載入更多指示器
        if (index == billingState.records.length) {
          if (!billingState.isLoading) {
            // 觸發載入更多
            WidgetsBinding.instance.addPostFrameCallback((_) {
              billingNotifier.loadMore();
            });
          }
          return const Padding(
            padding: EdgeInsets.all(16.0),
            child: Center(child: CircularProgressIndicator()),
          );
        }

        final record = billingState.records[index];
        return _buildBillingCard(record);
      },
    );
  }

  Widget _buildBillingCard(BillingRecord record) {
    Color statusColor;
    IconData statusIcon;
    String statusText;
    switch (record.status) {
      case BillingStatus.pending:
        statusColor = Colors.orange;
        statusIcon = Icons.pending;
        statusText = '待付款';
        break;
      case BillingStatus.paid:
        statusColor = Colors.green;
        statusIcon = Icons.check_circle;
        statusText = '已付款';
        break;
      case BillingStatus.overdue:
        statusColor = Colors.red;
        statusIcon = Icons.error;
        statusText = '逾期';
        break;
      default:
        statusColor = Colors.grey;
        statusIcon = Icons.help;
        statusText = '未知';
        break;
    }

    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 4.0),
      child: ListTile(
        leading: CircleAvatar(
          backgroundColor: record.userType == UserType.supplier
              ? Colors.blue.shade100
              : Colors.purple.shade100,
          child: Icon(
            record.userType == UserType.supplier ? Icons.business : Icons.group,
            size: 20,
          ),
        ),
        title: Text(
          record.userName,
          style: const TextStyle(fontWeight: FontWeight.w600),
        ),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const SizedBox(height: 4),
            Text('帳單編號：${record.invoiceNumber}'),
            Text(
                '帳期：${record.period} | 費率：${(record.feeRate * 100).toStringAsFixed(1)}%'),
            Text('金額：\$${record.amount.toStringAsFixed(0)}'),
            Text('到期日：${_formatDate(record.dueDate)}'),
          ],
        ),
        trailing: Wrap(
          direction: Axis.vertical,
          alignment: WrapAlignment.center,
          crossAxisAlignment: WrapCrossAlignment.center,
          spacing: 4,
          children: [
            Chip(
              label: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(statusIcon, size: 14, color: Colors.white),
                  const SizedBox(width: 4),
                  Text(
                    statusText,
                    style: const TextStyle(color: Colors.white),
                  ),
                ],
              ),
              backgroundColor: statusColor,
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 0),
            ),
            IconButton(
              icon: const Icon(Icons.visibility, size: 20),
              onPressed: () {
                // TODO: 查看詳情
              },
            ),
          ],
        ),
        onTap: () {
          // TODO: 導航到詳情頁面
        },
      ),
    );
  }

  String _formatDate(DateTime date) {
    return '${date.year}/${date.month.toString().padLeft(2, '0')}/${date.day.toString().padLeft(2, '0')}';
  }
}
