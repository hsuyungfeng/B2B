import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

class SuppliersPage extends ConsumerWidget {
  const SuppliersPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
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
                // TODO: 搜尋邏輯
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
                  selected: true,
                  onSelected: (selected) {},
                ),
                const SizedBox(width: 8),
                FilterChip(
                  label: const Text('活躍'),
                  selected: false,
                  onSelected: (selected) {},
                ),
                const SizedBox(width: 8),
                FilterChip(
                  label: const Text('停用'),
                  selected: false,
                  onSelected: (selected) {},
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          // 供應商列表
          Expanded(
            child: _buildSuppliersList(),
          ),
        ],
      ),
    );
  }

  Widget _buildSuppliersList() {
    // 模擬資料
    final List<Supplier> suppliers = [
      Supplier(
        id: '1',
        name: '台灣食品供應商',
        contactPerson: '王小明',
        phone: '0912-345-678',
        email: 'wang@example.com',
        status: SupplierStatus.active,
        createdAt: DateTime.now().subtract(const Duration(days: 10)),
      ),
      Supplier(
        id: '2',
        name: '國際貿易有限公司',
        contactPerson: '陳美華',
        phone: '0988-765-432',
        email: 'chen@example.com',
        status: SupplierStatus.inactive,
        createdAt: DateTime.now().subtract(const Duration(days: 30)),
      ),
      Supplier(
        id: '3',
        name: '生鮮農產品合作社',
        contactPerson: '林大雄',
        phone: '0933-222-111',
        email: 'lin@example.com',
        status: SupplierStatus.pending,
        createdAt: DateTime.now().subtract(const Duration(days: 5)),
      ),
      Supplier(
        id: '4',
        name: '飲料批發商',
        contactPerson: '張小燕',
        phone: '0977-888-999',
        email: 'chang@example.com',
        status: SupplierStatus.active,
        createdAt: DateTime.now().subtract(const Duration(days: 15)),
      ),
      Supplier(
        id: '5',
        name: '冷凍食品進口商',
        contactPerson: '李大仁',
        phone: '0922-333-444',
        email: 'li@example.com',
        status: SupplierStatus.active,
        createdAt: DateTime.now().subtract(const Duration(days: 20)),
      ),
    ];

    return ListView.builder(
      itemCount: suppliers.length,
      itemBuilder: (context, index) {
        final supplier = suppliers[index];
        return _buildSupplierCard(supplier);
      },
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
        trailing: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Chip(
              label: Text(
                _getStatusText(supplier.status),
                style: const TextStyle(color: Colors.white),
              ),
              backgroundColor: statusColor,
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 0),
            ),
            const SizedBox(height: 4),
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

  String _getStatusText(SupplierStatus status) {
    switch (status) {
      case SupplierStatus.active:
        return '活躍';
      case SupplierStatus.inactive:
        return '停用';
      case SupplierStatus.pending:
        return '審核中';
    }
  }
}

enum SupplierStatus {
  active,
  inactive,
  pending,
}

class Supplier {
  final String id;
  final String name;
  final String contactPerson;
  final String phone;
  final String email;
  final SupplierStatus status;
  final DateTime createdAt;

  const Supplier({
    required this.id,
    required this.name,
    required this.contactPerson,
    required this.phone,
    required this.email,
    required this.status,
    required this.createdAt,
  });
}
