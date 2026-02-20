import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../providers/suppliers_provider.dart';

class SuppliersPage extends ConsumerStatefulWidget {
  const SuppliersPage({super.key});

  @override
  ConsumerState<SuppliersPage> createState() => _SuppliersPageState();
}

class _SuppliersPageState extends ConsumerState<SuppliersPage> {
  // 防抖計時器
  Timer? _searchTimer;

  @override
  void initState() {
    super.initState();
    // 初始化時載入供應商資料
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(suppliersProvider.notifier).loadSuppliers(refresh: true);
    });
  }

  @override
  void dispose() {
    _searchTimer?.cancel();
    super.dispose();
  }

  // 防抖搜尋方法
  void _debounceSearch(String query) {
    _searchTimer?.cancel();
    _searchTimer = Timer(const Duration(milliseconds: 500), () {
      ref.read(suppliersProvider.notifier).searchSuppliers(query);
    });
  }

  // 更新供應商狀態
  void _updateSupplierStatus(String supplierId, SupplierStatus newStatus) {
    ref
        .read(suppliersProvider.notifier)
        .updateSupplierStatus(supplierId, newStatus);
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(suppliersProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('供應商管理'),
        actions: [
          IconButton(
            icon: const Icon(Icons.add),
            onPressed: () {
              // TODO: 新增供應商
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
              hintText: '搜尋供應商名稱、聯絡人、電話...',
              leading: const Icon(Icons.search),
              onChanged: (value) {
                // 防抖搜尋邏輯
                _debounceSearch(value);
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
                  onSelected: (selected) {
                    if (selected) {
                      ref.read(suppliersProvider.notifier).filterByStatus(null);
                    }
                  },
                ),
                const SizedBox(width: 8),
                FilterChip(
                  label: const Text('活躍'),
                  selected: state.selectedStatus == SupplierStatus.active,
                  onSelected: (selected) {
                    if (selected) {
                      ref
                          .read(suppliersProvider.notifier)
                          .filterByStatus(SupplierStatus.active);
                    }
                  },
                ),
                const SizedBox(width: 8),
                FilterChip(
                  label: const Text('停用'),
                  selected: state.selectedStatus == SupplierStatus.inactive,
                  onSelected: (selected) {
                    if (selected) {
                      ref
                          .read(suppliersProvider.notifier)
                          .filterByStatus(SupplierStatus.inactive);
                    }
                  },
                ),
                const SizedBox(width: 8),
                FilterChip(
                  label: const Text('審核中'),
                  selected: state.selectedStatus == SupplierStatus.pending,
                  onSelected: (selected) {
                    if (selected) {
                      ref
                          .read(suppliersProvider.notifier)
                          .filterByStatus(SupplierStatus.pending);
                    }
                  },
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          // 載入指示器
          if (state.isLoading && state.suppliers.isEmpty)
            const Expanded(
              child: Center(
                child: CircularProgressIndicator(),
              ),
            )
          // 錯誤訊息
          else if (state.error != null && state.suppliers.isEmpty)
            Expanded(
              child: Center(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Icon(Icons.error_outline,
                        size: 64, color: Colors.red),
                    const SizedBox(height: 16),
                    Text(
                      state.error!,
                      style: Theme.of(context).textTheme.bodyLarge,
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 16),
                    ElevatedButton(
                      onPressed: () {
                        ref
                            .read(suppliersProvider.notifier)
                            .loadSuppliers(refresh: true);
                      },
                      child: const Text('重試'),
                    ),
                  ],
                ),
              ),
            )
          // 供應商列表
          else
            Expanded(
              child: _buildSuppliersList(),
            ),
        ],
      ),
    );
  }

  Widget _buildSuppliersList() {
    final state = ref.watch(suppliersProvider);

    if (state.suppliers.isEmpty && !state.isLoading) {
      return const Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.inventory_2_outlined, size: 64, color: Colors.grey),
            SizedBox(height: 16),
            Text(
              '暫無供應商資料',
              style: TextStyle(fontSize: 16, color: Colors.grey),
            ),
          ],
        ),
      );
    }

    return NotificationListener<ScrollNotification>(
      onNotification: (scrollNotification) {
        if (scrollNotification is ScrollEndNotification &&
            scrollNotification.metrics.extentAfter == 0 &&
            !state.isLoading &&
            state.hasMore) {
          // 滾動到底部，載入更多
          ref.read(suppliersProvider.notifier).loadMore();
        }
        return false;
      },
      child: ListView.builder(
        itemCount: state.suppliers.length + (state.hasMore ? 1 : 0),
        itemBuilder: (context, index) {
          // 載入更多指示器
          if (index >= state.suppliers.length) {
            return const Padding(
              padding: EdgeInsets.all(16.0),
              child: Center(
                child: CircularProgressIndicator(),
              ),
            );
          }

          final supplier = state.suppliers[index];
          return _buildSupplierCard(supplier);
        },
      ),
    );
  }

  Widget _buildSupplierCard(Supplier supplier) {
    Color statusColor;
    switch (supplier.status) {
      case SupplierStatus.active:
        statusColor = Colors.green;
        break;
      case SupplierStatus.inactive:
        statusColor = Colors.red;
        break;
      case SupplierStatus.pending:
        statusColor = Colors.orange;
        break;
    }

    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 4.0),
      child: ListTile(
        leading: CircleAvatar(
          backgroundColor: Colors.blue.shade100,
          child: Text(
            supplier.name.substring(0, 1),
            style: const TextStyle(fontWeight: FontWeight.bold),
          ),
        ),
        title: Text(
          supplier.name,
          style: const TextStyle(fontWeight: FontWeight.w600),
        ),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const SizedBox(height: 4),
            Text('聯絡人：${supplier.contactPerson}'),
            Text('電話：${supplier.phone}'),
            Text('加入時間：${_formatDate(supplier.createdAt)}'),
          ],
        ),
        trailing: Row(
          mainAxisSize: MainAxisSize.min,
          mainAxisAlignment: MainAxisAlignment.end,
          children: [
            Chip(
              label: Text(
                _getStatusText(supplier.status),
                style: const TextStyle(color: Colors.white),
              ),
              backgroundColor: statusColor,
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 0),
            ),
            const SizedBox(width: 8),
            PopupMenuButton<SupplierStatus>(
              icon: const Icon(Icons.more_vert, size: 20),
              itemBuilder: (context) => [
                PopupMenuItem(
                  value: SupplierStatus.active,
                  child: Row(
                    children: [
                      Icon(Icons.check_circle, color: Colors.green),
                      const SizedBox(width: 8),
                      const Text('設為活躍'),
                    ],
                  ),
                ),
                PopupMenuItem(
                  value: SupplierStatus.inactive,
                  child: Row(
                    children: [
                      Icon(Icons.remove_circle, color: Colors.red),
                      const SizedBox(width: 8),
                      const Text('設為停用'),
                    ],
                  ),
                ),
                PopupMenuItem(
                  value: SupplierStatus.pending,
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
                _updateSupplierStatus(supplier.id, newStatus);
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

  String _getStatusText(SupplierStatus status) {
    switch (status) {
      case SupplierStatus.active:
        return '啟用中';
      case SupplierStatus.inactive:
        return '已停用';
      case SupplierStatus.pending:
        return '待審核';
    }
  }
}
