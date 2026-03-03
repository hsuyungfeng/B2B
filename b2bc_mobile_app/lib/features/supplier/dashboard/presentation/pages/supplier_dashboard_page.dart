import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// 供應商儀表板頁面
class SupplierDashboardPage extends ConsumerWidget {
  const SupplierDashboardPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('供應商儀表板'),
        actions: [
          IconButton(
            icon: const Icon(Icons.notifications),
            onPressed: () {
              // 前往通知頁面
            },
          ),
          IconButton(
            icon: const Icon(Icons.settings),
            onPressed: () {
              // 前往設定頁面
            },
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 歡迎訊息
            _buildWelcomeSection(context),
            const SizedBox(height: 24),

            // 快速統計卡片
            _buildStatsGrid(context),
            const SizedBox(height: 24),

            // 待處理事項
            _buildPendingTasks(context),
            const SizedBox(height: 24),

            // 近期訂單
            _buildRecentOrders(context),
          ],
        ),
      ),
      bottomNavigationBar: _buildBottomNavigationBar(),
    );
  }

  Widget _buildWelcomeSection(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const CircleAvatar(
                  radius: 30,
                  backgroundColor: Colors.green,
                  child: Icon(Icons.business, size: 30, color: Colors.white),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '新鮮農場',
                        style: Theme.of(context).textTheme.titleLarge?.copyWith(
                              fontWeight: FontWeight.bold,
                            ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '歡迎回來！',
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                              color: Colors.grey[600],
                            ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            Text(
              '今日待處理：5筆新訂單，3個團購主申請',
              style: Theme.of(context).textTheme.bodyMedium,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStatsGrid(BuildContext context) {
    return GridView.count(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      crossAxisCount: 2,
      crossAxisSpacing: 16,
      mainAxisSpacing: 16,
      childAspectRatio: 1.5,
      children: [
        _buildStatCard(
          context: context,
          title: '今日訂單',
          value: '25',
          icon: Icons.shopping_cart,
          color: Colors.blue,
          onTap: () {
            // 前往訂單頁面
          },
        ),
        _buildStatCard(
          context: context,
          title: '待出貨',
          value: '8',
          icon: Icons.local_shipping,
          color: Colors.orange,
          onTap: () {
            // 前往待出貨頁面
          },
        ),
        _buildStatCard(
          context: context,
          title: '本月營收',
          value: 'NT\$ 128,500',
          icon: Icons.attach_money,
          color: Colors.green,
          onTap: () {
            // 前往營收頁面
          },
        ),
        _buildStatCard(
          context: context,
          title: '合作團購主',
          value: '32',
          icon: Icons.people,
          color: Colors.purple,
          onTap: () {
            // 前往團購主頁面
          },
        ),
      ],
    );
  }

  Widget _buildStatCard({
    required BuildContext context,
    required String title,
    required String value,
    required IconData icon,
    required Color color,
    required VoidCallback onTap,
  }) {
    return Card(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 32, color: color),
              const SizedBox(height: 8),
              Text(
                value,
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
              ),
              const SizedBox(height: 4),
              Text(
                title,
                style: Theme.of(
                  context,
                ).textTheme.bodyMedium?.copyWith(color: Colors.grey[600]),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildPendingTasks(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  '待處理事項',
                  style: Theme.of(
                    context,
                  ).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold),
                ),
                TextButton(
                  onPressed: () {
                    // 查看全部
                  },
                  child: const Text('查看全部'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            _buildTaskItem(
              context: context,
              title: '處理新訂單',
              description: '5筆新訂單等待處理',
              icon: Icons.shopping_cart_checkout,
              color: Colors.blue,
            ),
            const Divider(),
            _buildTaskItem(
              context: context,
              title: '審核團購主申請',
              description: '3個團購主等待審核',
              icon: Icons.person_add,
              color: Colors.green,
            ),
            const Divider(),
            _buildTaskItem(
              context: context,
              title: '更新庫存',
              description: '8個商品庫存不足',
              icon: Icons.inventory,
              color: Colors.orange,
            ),
            const Divider(),
            _buildTaskItem(
              context: context,
              title: '審核團購主申請',
              description: '3個團購主等待審核',
              icon: Icons.person_add,
              color: Colors.green,
            ),
            const Divider(),
            _buildTaskItem(
              context: context,
              title: '更新商品價格',
              description: '8個商品價格需要更新',
              icon: Icons.price_change,
              color: Colors.orange,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTaskItem({
    required BuildContext context,
    required String title,
    required String description,
    required IconData icon,
    required Color color,
  }) {
    return ListTile(
      leading: Container(
        width: 40,
        height: 40,
        decoration: BoxDecoration(
          color:
              color.withAlpha(25), // Equivalent to 0.1 opacity (255 * 0.1 ≈ 25)
          borderRadius: BorderRadius.circular(8),
        ),
        child: Icon(icon, color: color),
      ),
      title: Text(title),
      subtitle: Text(description),
      trailing: IconButton(
        icon: const Icon(Icons.arrow_forward_ios, size: 16),
        onPressed: () {
          // 處理任務
        },
      ),
      onTap: () {
        // 處理任務
      },
    );
  }

  Widget _buildRecentOrders(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  '近期訂單',
                  style: Theme.of(
                    context,
                  ).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold),
                ),
                TextButton(
                  onPressed: () {
                    // 查看全部
                  },
                  child: const Text('查看全部'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            _buildOrderItem(
              context: context,
              orderId: '#12345',
              customer: '王團購主',
              amount: 'NT\$ 8,500',
              status: '待出貨',
              statusColor: Colors.orange,
            ),
            const Divider(),
            _buildOrderItem(
              context: context,
              orderId: '#12344',
              customer: '李團購主',
              amount: 'NT\$ 12,300',
              status: '已出貨',
              statusColor: Colors.green,
            ),
            const Divider(),
            _buildOrderItem(
              context: context,
              orderId: '#12343',
              customer: '張團購主',
              amount: 'NT\$ 5,800',
              status: '處理中',
              statusColor: Colors.blue,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildOrderItem({
    required BuildContext context,
    required String orderId,
    required String customer,
    required String amount,
    required String status,
    required Color statusColor,
  }) {
    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: Container(
        width: 40,
        height: 40,
        decoration: BoxDecoration(
          color: Colors.blue
              .withAlpha(25), // Equivalent to 0.1 opacity (255 * 0.1 ≈ 25)
          borderRadius: BorderRadius.circular(8),
        ),
        child: const Icon(Icons.shopping_cart, color: Colors.blue),
      ),
      title: Text('訂單 $orderId'),
      subtitle: Text(customer),
      trailing: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Text(
            amount,
            style: Theme.of(
              context,
            ).textTheme.bodyLarge?.copyWith(fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 4),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
            decoration: BoxDecoration(
              color: statusColor
                  .withAlpha(25), // Equivalent to 0.1 opacity (255 * 0.1 ≈ 25)
              borderRadius: BorderRadius.circular(12),
            ),
            child: Text(
              status,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: statusColor,
                    fontWeight: FontWeight.bold,
                  ),
            ),
          ),
        ],
      ),
      onTap: () {
        // 查看訂單詳情
      },
    );
  }

  Widget _buildBottomNavigationBar() {
    return BottomNavigationBar(
      currentIndex: 0,
      type: BottomNavigationBarType.fixed,
      items: const [
        BottomNavigationBarItem(icon: Icon(Icons.dashboard), label: '儀表板'),
        BottomNavigationBarItem(icon: Icon(Icons.inventory), label: '商品'),
        BottomNavigationBarItem(icon: Icon(Icons.shopping_cart), label: '訂單'),
        BottomNavigationBarItem(icon: Icon(Icons.people), label: '團購主'),
        BottomNavigationBarItem(icon: Icon(Icons.business), label: '我的'),
      ],
      onTap: (index) {
        // 處理導航
      },
    );
  }
}
