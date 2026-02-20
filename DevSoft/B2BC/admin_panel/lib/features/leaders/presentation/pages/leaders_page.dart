import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:admin_panel/features/leaders/providers/leaders_provider.dart';

class LeadersPage extends ConsumerWidget {
  const LeadersPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(leadersProvider);
    final notifier = ref.read(leadersProvider.notifier);

    // 初次載入資料
    if (state.leaders.isEmpty && !state.isLoading && state.error == null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        notifier.loadLeaders(refresh: true);
      });
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text('團購主管理'),
        actions: [
          IconButton(
            icon: const Icon(Icons.add),
            onPressed: () {
              // TODO: 新增團購主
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
              hintText: '搜尋團購主姓名、電話、電子郵件...',
              leading: const Icon(Icons.search),
              onChanged: (value) {
                // 防抖動搜尋
                Future.delayed(const Duration(milliseconds: 300), () {
                  notifier.searchLeaders(value);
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
                  selected: state.selectedStatus == LeaderStatus.active,
                  onSelected: (_) =>
                      notifier.filterByStatus(LeaderStatus.active),
                ),
                const SizedBox(width: 8),
                FilterChip(
                  label: const Text('停用'),
                  selected: state.selectedStatus == LeaderStatus.inactive,
                  onSelected: (_) =>
                      notifier.filterByStatus(LeaderStatus.inactive),
                ),
                const SizedBox(width: 8),
                FilterChip(
                  label: const Text('審核中'),
                  selected: state.selectedStatus == LeaderStatus.pending,
                  onSelected: (_) =>
                      notifier.filterByStatus(LeaderStatus.pending),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          // 團購主列表
          Expanded(
            child: _buildLeadersList(state, ref),
          ),
        ],
      ),
    );
  }

  Widget _buildLeadersList(LeadersState state, WidgetRef ref) {
    // 載入中顯示
    if (state.isLoading && state.leaders.isEmpty) {
      return const Center(
        child: CircularProgressIndicator(),
      );
    }

    // 錯誤顯示
    if (state.error != null && state.leaders.isEmpty) {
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
              onPressed: () =>
                  ref.read(leadersProvider.notifier).loadLeaders(refresh: true),
              child: const Text('重試'),
            ),
          ],
        ),
      );
    }

    // 空資料顯示
    if (state.leaders.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.group_off, size: 64, color: Colors.grey),
            const SizedBox(height: 16),
            const Text('暫無團購主資料', style: TextStyle(color: Colors.grey)),
            const SizedBox(height: 8),
            Text(
              state.searchQuery?.isNotEmpty == true
                  ? '搜尋 "${state.searchQuery}" 無結果'
                  : '點擊下方按鈕新增團購主',
              style: const TextStyle(color: Colors.grey),
            ),
          ],
        ),
      );
    }

    // 團購主列表
    return RefreshIndicator(
      onRefresh: () async {
        await ref.read(leadersProvider.notifier).loadLeaders(refresh: true);
      },
      child: ListView.builder(
        itemCount: state.leaders.length + (state.hasMore ? 1 : 0),
        itemBuilder: (context, index) {
          // 載入更多指示器
          if (index >= state.leaders.length) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(16.0),
                child: state.isLoading
                    ? const CircularProgressIndicator()
                    : ElevatedButton(
                        onPressed: () =>
                            ref.read(leadersProvider.notifier).loadMore(),
                        child: const Text('載入更多'),
                      ),
              ),
            );
          }

          final leader = state.leaders[index];
          return _buildLeaderCard(leader, ref);
        },
      ),
    );
  }

  Widget _buildLeaderCard(Leader leader, WidgetRef ref) {
    Color statusColor;
    switch (leader.status) {
      case LeaderStatus.active:
        statusColor = Colors.green;
        break;
      case LeaderStatus.inactive:
        statusColor = Colors.red;
        break;
      case LeaderStatus.pending:
        statusColor = Colors.orange;
        break;
    }

    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 4.0),
      child: ListTile(
        leading: CircleAvatar(
          backgroundColor: Colors.purple.shade100,
          child: Text(
            leader.name.substring(0, 1),
            style: const TextStyle(fontWeight: FontWeight.bold),
          ),
        ),
        title: Text(
          leader.name,
          style: const TextStyle(fontWeight: FontWeight.w600),
        ),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const SizedBox(height: 4),
            Text('電話：${leader.phone}'),
            Text('區域：${leader.area}'),
            Text(
                '訂單數：${leader.totalOrders} | 營收：\$${leader.totalRevenue.toStringAsFixed(0)}'),
            Text('加入時間：${_formatDate(leader.createdAt)}'),
          ],
        ),
        trailing: Row(
          mainAxisSize: MainAxisSize.min,
          mainAxisAlignment: MainAxisAlignment.end,
          children: [
            Chip(
              label: Text(
                _getStatusText(leader.status),
                style: const TextStyle(color: Colors.white),
              ),
              backgroundColor: statusColor,
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 0),
            ),
            const SizedBox(width: 8),
            PopupMenuButton<LeaderStatus>(
              padding: EdgeInsets.zero,
              icon: const Icon(Icons.more_vert, size: 20),
              itemBuilder: (context) => [
                PopupMenuItem(
                  value: LeaderStatus.active,
                  child: Row(
                    children: [
                      Icon(Icons.check_circle, color: Colors.green),
                      const SizedBox(width: 8),
                      const Text('設為啟用中'),
                    ],
                  ),
                ),
                PopupMenuItem(
                  value: LeaderStatus.inactive,
                  child: Row(
                    children: [
                      Icon(Icons.remove_circle, color: Colors.red),
                      const SizedBox(width: 8),
                      const Text('設為停用'),
                    ],
                  ),
                ),
                PopupMenuItem(
                  value: LeaderStatus.pending,
                  child: Row(
                    children: [
                      Icon(Icons.pending, color: Colors.orange),
                      const SizedBox(width: 8),
                      const Text('設為審核中'),
                    ],
                  ),
                ),
              ],
              onSelected: (newStatus) {
                _updateLeaderStatus(leader.id, newStatus, ref);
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

  String _getStatusText(LeaderStatus status) {
    switch (status) {
      case LeaderStatus.active:
        return '啟用中';
      case LeaderStatus.inactive:
        return '已停用';
      case LeaderStatus.pending:
        return '待審核';
    }
  }

  void _updateLeaderStatus(
      String leaderId, LeaderStatus newStatus, WidgetRef ref) {
    ref.read(leadersProvider.notifier).updateLeaderStatus(leaderId, newStatus);
    // TODO: 顯示成功訊息
  }
}
