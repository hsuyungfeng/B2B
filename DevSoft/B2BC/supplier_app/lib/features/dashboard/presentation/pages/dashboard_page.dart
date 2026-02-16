import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/providers/core_providers.dart';

class DashboardPage extends ConsumerWidget {
  const DashboardPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isAuthenticated = ref.watch(supplierIsAuthenticatedProvider);
    final isLoading = ref.watch(supplierIsLoadingProvider);
    final supplierName = ref.watch(supplierNameProvider);

    if (isLoading) {
      return const Scaffold(
        body: Center(
          child: CircularProgressIndicator(),
        ),
      );
    }

    if (!isAuthenticated) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        context.go('/login');
      });
      return const Scaffold(
        body: Center(
          child: CircularProgressIndicator(),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: Text('歡迎, ${supplierName ?? "供應商"}'),
        actions: [
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: () async {
              await ref.read(supplierAuthStateProvider.notifier).logout();
              context.go('/login');
            },
          ),
        ],
      ),
      body: _buildDashboard(context),
      drawer: _buildDrawer(context),
    );
  }

  Widget _buildDashboard(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            '供應商儀表板',
            style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 24),
          Expanded(
            child: GridView.count(
              shrinkWrap: true,
              crossAxisCount: 2,
              crossAxisSpacing: 16,
              mainAxisSpacing: 16,
              childAspectRatio: 1.5,
              children: [
                _buildDashboardCard(
                  context: context,
                  icon: Icons.inventory_2,
                  title: '商品管理',
                  subtitle: '管理您的商品',
                  color: Colors.blue,
                  onTap: (context) => context.push('/supplier/products'),
                ),
                _buildDashboardCard(
                  context: context,
                  icon: Icons.shopping_cart,
                  title: '訂單管理',
                  subtitle: '查看與處理訂單',
                  color: Colors.green,
                  onTap: (context) => context.push('/supplier/orders'),
                ),
                _buildDashboardCard(
                  context: context,
                  icon: Icons.analytics,
                  title: '銷售分析',
                  subtitle: '查看銷售數據',
                  color: Colors.orange,
                  onTap: (context) => context.push('/supplier/analytics'),
                ),
                _buildDashboardCard(
                  context: context,
                  icon: Icons.attach_money,
                  title: '財務管理',
                  subtitle: '查看財務報表',
                  color: Colors.teal,
                  onTap: (context) => context.push('/supplier/finance'),
                ),
                _buildDashboardCard(
                  context: context,
                  icon: Icons.person,
                  title: '個人資料',
                  subtitle: '管理個人資訊',
                  color: Colors.indigo,
                  onTap: (context) => context.push('/supplier/profile'),
                ),
                _buildDashboardCard(
                  context: context,
                  icon: Icons.settings,
                  title: '帳戶設定',
                  subtitle: '管理供應商資訊',
                  color: Colors.purple,
                  onTap: (context) => context.push('/supplier/settings'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDashboardCard({
    required BuildContext context,
    required IconData icon,
    required String title,
    required String subtitle,
    required Color color,
    required Function(BuildContext) onTap,
  }) {
    return Card(
      elevation: 4,
      child: InkWell(
        onTap: () => onTap(context),
        borderRadius: BorderRadius.circular(12),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 48, color: color),
              const SizedBox(height: 12),
              Text(
                title,
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 4),
              Text(
                subtitle,
                style: TextStyle(
                  fontSize: 14,
                  color: Colors.grey[600],
                ),
                textAlign: TextAlign.center,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildDrawer(BuildContext context) {
    return Drawer(
      child: ListView(
        padding: EdgeInsets.zero,
        children: [
          DrawerHeader(
            decoration: BoxDecoration(
              color: Theme.of(context).primaryColor,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                Text(
                  '供應商平台',
                  style: TextStyle(
                    fontSize: 24,
                    fontWeight: FontWeight.bold,
                    color: Colors.white,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  '專業的 B2B 供應商管理',
                  style: TextStyle(
                    fontSize: 14,
                    color: Colors.white.withOpacity(0.8),
                  ),
                ),
              ],
            ),
          ),
          ListTile(
            leading: const Icon(Icons.dashboard),
            title: const Text('儀表板'),
            onTap: () {
              Navigator.pop(context);
              context.go('/supplier/dashboard');
            },
          ),
          ListTile(
            leading: const Icon(Icons.inventory_2),
            title: const Text('商品管理'),
            onTap: () {
              Navigator.pop(context);
              context.push('/supplier/products');
            },
          ),
          ListTile(
            leading: const Icon(Icons.shopping_cart),
            title: const Text('訂單管理'),
            onTap: () {
              Navigator.pop(context);
              context.push('/supplier/orders');
            },
          ),
          ListTile(
            leading: const Icon(Icons.analytics),
            title: const Text('銷售分析'),
            onTap: () {
              Navigator.pop(context);
              context.push('/supplier/analytics');
            },
          ),
          ListTile(
            leading: const Icon(Icons.attach_money),
            title: const Text('財務管理'),
            onTap: () {
              Navigator.pop(context);
              context.push('/supplier/finance');
            },
          ),
          ListTile(
            leading: const Icon(Icons.person),
            title: const Text('個人資料'),
            onTap: () {
              Navigator.pop(context);
              context.push('/supplier/profile');
            },
          ),
          ListTile(
            leading: const Icon(Icons.settings),
            title: const Text('帳戶設定'),
            onTap: () {
              Navigator.pop(context);
              context.push('/supplier/settings');
            },
          ),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.logout),
            title: const Text('登出'),
            onTap: () async {
              final ref = ProviderScope.containerOf(context);
              await ref.read(supplierAuthStateProvider.notifier).logout();
              context.go('/login');
            },
          ),
        ],
      ),
    );
  }
}
