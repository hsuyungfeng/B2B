import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// 團購主儀表板頁面
class LeaderDashboardPage extends ConsumerWidget {
  const LeaderDashboardPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('團購主儀表板'),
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

            // 近期活動
            _buildRecentActivity(context),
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
                  backgroundColor: Colors.blue,
                  child: Icon(Icons.person, size: 30, color: Colors.white),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '王團購主',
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
              '今日待處理：3筆新訂單，2個供應商申請',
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
          value: '12',
          icon: Icons.shopping_cart,
          color: Colors.blue,
          onTap: () {
            // 前往訂單頁面
          },
        ),
        _buildStatCard(
          context: context,
          title: '待處理',
          value: '3',
          icon: Icons.pending_actions,
          color: Colors.orange,
          onTap: () {
            // 前往待處理頁面
          },
        ),
        _buildStatCard(
          context: context,
          title: '本月營收',
          value: 'NT\$ 45,800',
          icon: Icons.attach_money,
          color: Colors.green,
          onTap: () {
            // 前往營收頁面
          },
        ),
        _buildStatCard(
          context: context,
          title: '活躍消費者',
          value: '156',
          icon: Icons.people,
          color: Colors.purple,
          onTap: () {
            // 前往消費者頁面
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
              title: '確認新訂單',
              description: '3筆新訂單等待確認',
              icon: Icons.shopping_cart_checkout,
              color: Colors.blue,
            ),
            const Divider(),
            _buildTaskItem(
              context: context,
              title: '處理供應商申請',
              description: '2個供應商等待審核',
              icon: Icons.business,
              color: Colors.green,
            ),
            const Divider(),
            _buildTaskItem(
              context: context,
              title: '更新商品庫存',
              description: '5個商品庫存不足',
              icon: Icons.inventory,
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

  Widget _buildRecentActivity(BuildContext context) {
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
                  '近期活動',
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
            _buildActivityItem(
              context: context,
              title: '新訂單成立',
              description: '消費者 張先生 購買了 蘋果 x 5',
              time: '10分鐘前',
            ),
            const Divider(),
            _buildActivityItem(
              context: context,
              title: '供應商申請',
              description: '新鮮農場 申請成為您的供應商',
              time: '1小時前',
            ),
            const Divider(),
            _buildActivityItem(
              context: context,
              title: '付款完成',
              description: '訂單 #12345 付款已完成',
              time: '2小時前',
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildActivityItem({
    required BuildContext context,
    required String title,
    required String description,
    required String time,
  }) {
    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: Container(
        width: 40,
        height: 40,
        decoration: const BoxDecoration(
          color: Colors.blue,
          shape: BoxShape.circle,
        ),
      ),
      title: Text(title),
      subtitle: Text(description),
      trailing: Text(
        time,
        style: Theme.of(
          context,
        ).textTheme.bodySmall?.copyWith(color: Colors.grey[500]),
      ),
    );
  }

  Widget _buildBottomNavigationBar() {
    return BottomNavigationBar(
      currentIndex: 0,
      type: BottomNavigationBarType.fixed,
      items: const [
        BottomNavigationBarItem(icon: Icon(Icons.dashboard), label: '儀表板'),
        BottomNavigationBarItem(icon: Icon(Icons.store), label: '商品'),
        BottomNavigationBarItem(icon: Icon(Icons.shopping_cart), label: '訂單'),
        BottomNavigationBarItem(icon: Icon(Icons.people), label: '供應商'),
        BottomNavigationBarItem(icon: Icon(Icons.person), label: '我的'),
      ],
      onTap: (index) {
        // 處理導航
      },
    );
  }
}
