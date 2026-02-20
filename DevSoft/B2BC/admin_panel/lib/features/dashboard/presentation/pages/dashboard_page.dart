import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

class DashboardPage extends ConsumerWidget {
  const DashboardPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('管理後台儀表板'),
        actions: [
          IconButton(
            icon: const Icon(Icons.settings),
            onPressed: () {},
          ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 統計卡片
            const Row(
              children: [
                StatCard(title: '供應商數', value: '128', icon: Icons.business),
                SizedBox(width: 16),
                StatCard(title: '團購主數', value: '456', icon: Icons.group),
                SizedBox(width: 16),
                StatCard(title: '消費者數', value: '2,890', icon: Icons.people),
              ],
            ),
            const SizedBox(height: 24),

            // 近期活動
            Expanded(
              child: ListView(
                children: [
                  ListTile(
                    leading: const Icon(Icons.shopping_cart),
                    title: const Text('新訂單'),
                    subtitle: const Text('10分鐘前'),
                    trailing: const Chip(label: Text('5')),
                    onTap: () {},
                  ),
                  ListTile(
                    leading: const Icon(Icons.business),
                    title: const Text('供應商管理'),
                    subtitle: const Text('管理供應商資料'),
                    trailing: const Icon(Icons.arrow_forward_ios, size: 16),
                    onTap: () {
                      GoRouter.of(context).push('/admin/suppliers');
                    },
                  ),
                  ListTile(
                    leading: const Icon(Icons.group),
                    title: const Text('團購主管理'),
                    subtitle: const Text('管理團購主資料'),
                    trailing: const Icon(Icons.arrow_forward_ios, size: 16),
                    onTap: () {
                      GoRouter.of(context).push('/admin/leaders');
                    },
                  ),
                  ListTile(
                    leading: const Icon(Icons.people),
                    title: const Text('消費者管理'),
                    subtitle: const Text('管理消費者資料'),
                    trailing: const Icon(Icons.arrow_forward_ios, size: 16),
                    onTap: () {
                      GoRouter.of(context).push('/admin/consumers');
                    },
                  ),
                  ListTile(
                    leading: const Icon(Icons.receipt),
                    title: const Text('帳單管理'),
                    subtitle: const Text('管理平台使用費帳單'),
                    trailing: const Icon(Icons.arrow_forward_ios, size: 16),
                    onTap: () {
                      GoRouter.of(context).push('/admin/billing');
                    },
                  ),
                  // 更多列表項目...
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class StatCard extends StatelessWidget {
  final String title;
  final String value;
  final IconData icon;

  const StatCard({
    required this.title,
    required this.value,
    required this.icon,
    super.key,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(icon, size: 32, color: Colors.blue),
              const SizedBox(height: 12),
              Text(
                value,
                style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
              ),
              const SizedBox(height: 4),
              Text(
                title,
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: Colors.grey[600],
                    ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
