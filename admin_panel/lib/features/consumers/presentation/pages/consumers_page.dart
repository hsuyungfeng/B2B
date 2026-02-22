import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart' hide Consumer;
import 'package:admin_panel/features/consumers/providers/consumers_provider.dart'
    as providers;

class ConsumersPage extends ConsumerWidget {
  const ConsumersPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(providers.consumersProvider);
    final notifier = ref.read(providers.consumersProvider.notifier);

    // 初次載入資料
    if (state.consumers.isEmpty && !state.isLoading && state.error == null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        notifier.loadConsumers(refresh: true);
      });
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text('消費者管理'),
        actions: [
          IconButton(
            icon: const Icon(Icons.add),
            onPressed: () {
              // TODO: 新增消費者
            },
          ),
        ],
      ),
      body: Column(
        children: [
          // 搜尋欄
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: SearchBar(
              hintText: '搜尋消費者姓名、電話、電子郵件...',
              leading: const Icon(Icons.search),
              onChanged: (value) {
                // 防抖動搜尋
                Future.delayed(const Duration(milliseconds: 300), () {
                  notifier.searchConsumers(value);
                });
              },
            ),
          ),
          // 篩選選項
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16.0),
            child: Row(
              children: [
                FilterChip(
                  label: const Text('全部'),
                  selected: state.selectedStatus == null,
                  onSelected: (_) => notifier.filterByStatus(null),
                ),
                const SizedBox(width: 8),
                FilterChip(
                  label: const Text('活躍'),
                  selected:
                      state.selectedStatus == providers.ConsumerStatus.active,
                  onSelected: (_) =>
                      notifier.filterByStatus(providers.ConsumerStatus.active),
                ),
                const SizedBox(width: 8),
                FilterChip(
                  label: const Text('停用'),
                  selected:
                      state.selectedStatus == providers.ConsumerStatus.inactive,
                  onSelected: (_) => notifier
                      .filterByStatus(providers.ConsumerStatus.inactive),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          // 消費者列表
          Expanded(
            child: _buildConsumersList(state, ref),
          ),
        ],
      ),
    );
  }

  Widget _buildConsumersList(providers.ConsumersState state, WidgetRef ref) {
    // 載入中顯示
    if (state.isLoading && state.consumers.isEmpty) {
      return const Center(
        child: CircularProgressIndicator(),
      );
    }

    // 錯誤顯示
    if (state.error != null && state.consumers.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.error_outline, color: Colors.red, size: 64),
            const SizedBox(height: 16),
            Text(
              state.error!,
              style: const TextStyle(color: Colors.red),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () => ref
                  .read(providers.consumersProvider.notifier)
                  .loadConsumers(refresh: true),
              child: const Text('重試'),
            ),
          ],
        ),
      );
    }

    // 空資料顯示
    if (state.consumers.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.person_off, size: 64, color: Colors.grey),
            const SizedBox(height: 16),
            const Text('暫無消費者資料', style: TextStyle(color: Colors.grey)),
            const SizedBox(height: 8),
            Text(
              state.searchQuery?.isNotEmpty == true
                  ? '搜尋 "${state.searchQuery}" 無結果'
                  : '目前沒有消費者註冊',
              style: const TextStyle(color: Colors.grey),
            ),
          ],
        ),
      );
    }

    // 消費者列表
    return RefreshIndicator(
      onRefresh: () async {
        await ref
            .read(providers.consumersProvider.notifier)
            .loadConsumers(refresh: true);
      },
      child: ListView.builder(
        itemCount: state.consumers.length + (state.hasMore ? 1 : 0),
        itemBuilder: (context, index) {
          // 載入更多指示器
          if (index >= state.consumers.length) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(16.0),
                child: state.isLoading
                    ? const CircularProgressIndicator()
                    : ElevatedButton(
                        onPressed: () => ref
                            .read(providers.consumersProvider.notifier)
                            .loadMore(),
                        child: const Text('載入更多'),
                      ),
              ),
            );
          }

          final consumer = state.consumers[index];
          return _buildConsumerCard(consumer);
        },
      ),
    );
  }

  Widget _buildConsumerCard(providers.Consumer consumer) {
    Color statusColor;
    switch (consumer.status) {
      case providers.ConsumerStatus.active:
        statusColor = Colors.green;
        break;
      case providers.ConsumerStatus.inactive:
        statusColor = Colors.red;
        break;
      default:
        statusColor = Colors.grey;
        break;
    }

    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 4.0),
      child: ListTile(
        leading: CircleAvatar(
          backgroundColor: Colors.amber.shade100,
          child: Text(
            consumer.name.substring(0, 1),
            style: const TextStyle(fontWeight: FontWeight.bold),
          ),
        ),
        title: Text(
          consumer.name,
          style: const TextStyle(fontWeight: FontWeight.w600),
        ),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const SizedBox(height: 4),
            Text('電話：${consumer.phone}'),
            Text('地址：${consumer.address}'),
            Text(
                '訂單數：${consumer.totalOrders} | 消費金額：\$${consumer.totalSpent.toStringAsFixed(0)}'),
            Text('註冊時間：${_formatDate(consumer.createdAt)}'),
          ],
        ),
        trailing: Wrap(
          direction: Axis.vertical,
          alignment: WrapAlignment.center,
          crossAxisAlignment: WrapCrossAlignment.center,
          spacing: 4,
          children: [
            Chip(
              label: Text(
                _getStatusText(consumer.status),
                style: const TextStyle(color: Colors.white),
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

  String _getStatusText(providers.ConsumerStatus status) {
    switch (status) {
      case providers.ConsumerStatus.active:
        return '啟用中';
      case providers.ConsumerStatus.inactive:
        return '已停用';
      default:
        return '未知';
    }
  }
}
