import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../providers/reports_provider.dart';

class ReportsPage extends ConsumerWidget {
  const ReportsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final reportsState = ref.watch(reportsProvider);
    final reportsNotifier = ref.read(reportsProvider.notifier);

    // 載入初始數據
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (reportsState.platformStats == null && !reportsState.isLoading) {
        reportsNotifier.loadReports();
      }
    });

    return Scaffold(
      appBar: AppBar(
        title: const Text('報表與分析'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () {
              reportsNotifier.refresh();
            },
          ),
        ],
      ),
      body: _buildContent(reportsState, context, ref),
    );
  }

  Widget _buildContent(
      ReportsState state, BuildContext context, WidgetRef ref) {
    if (state.isLoading && state.platformStats == null) {
      return const Center(child: CircularProgressIndicator());
    }

    if (state.error != null && state.platformStats == null) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text('載入失敗: ${state.error}'),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () {
                ref.read(reportsProvider.notifier).loadReports();
              },
              child: const Text('重試'),
            ),
          ],
        ),
      );
    }

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // 平台統計卡片
          _buildPlatformStats(state.platformStats),
          const SizedBox(height: 24),
          // 收入趨勢
          _buildRevenueTrend(state.revenueTrend, context),
          const SizedBox(height: 24),
          // 用戶增長
          _buildUserGrowth(state.userGrowth, context),
          const SizedBox(height: 24),
          // 數據時間範圍
          if (state.platformStats != null)
            _buildLastUpdated(state.platformStats!.lastUpdated),
        ],
      ),
    );
  }

  Widget _buildPlatformStats(PlatformStats? stats) {
    if (stats == null) {
      return const SizedBox();
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          '平台總統計',
          style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 16),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 16,
          crossAxisSpacing: 16,
          childAspectRatio: 1.5,
          children: [
            _buildStatCard(
              '供應商數',
              stats.suppliersCount.toString(),
              Icons.business,
              Colors.blue,
            ),
            _buildStatCard(
              '團購主數',
              stats.leadersCount.toString(),
              Icons.group,
              Colors.green,
            ),
            _buildStatCard(
              '消費者數',
              stats.consumersCount.toString(),
              Icons.people,
              Colors.purple,
            ),
            _buildStatCard(
              '總訂單數',
              stats.totalOrders.toString(),
              Icons.shopping_cart,
              Colors.orange,
            ),
            _buildStatCard(
              '總營收',
              '\$${stats.totalRevenue.toStringAsFixed(0)}',
              Icons.attach_money,
              Colors.teal,
            ),
            _buildStatCard(
              '平台手續費',
              '\$${stats.platformFees.toStringAsFixed(0)}',
              Icons.receipt,
              Colors.red,
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildStatCard(
      String title, String value, IconData icon, Color color) {
    return Card(
      elevation: 2,
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Icon(icon, color: color, size: 24),
                Text(
                  title,
                  style: TextStyle(
                    fontSize: 14,
                    color: Colors.grey[600],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              value,
              style: const TextStyle(
                fontSize: 24,
                fontWeight: FontWeight.bold,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRevenueTrend(List<TimeSeriesData> trend, BuildContext context) {
    if (trend.isEmpty) {
      return _buildEmptySection('收入趨勢', '暫無收入數據');
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          '收入趨勢 (最近30天)',
          style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              children: [
                // 簡單條形圖（使用 Container 模擬）
                SizedBox(
                  height: 200,
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: trend.map((data) {
                      final maxRevenue = trend.map((d) => d.revenue).fold(
                          0.0, (max, revenue) => revenue > max ? revenue : max);
                      final height = maxRevenue > 0
                          ? (data.revenue / maxRevenue * 150)
                          : 0.0;

                      return Expanded(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 4.0),
                          child: Column(
                            children: [
                              Container(
                                height: height,
                                decoration: BoxDecoration(
                                  color: Colors.blue,
                                  borderRadius: BorderRadius.circular(4),
                                ),
                              ),
                              const SizedBox(height: 8),
                              Text(
                                '${data.date.day}/${data.date.month}',
                                style: const TextStyle(fontSize: 10),
                                textAlign: TextAlign.center,
                              ),
                            ],
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
                const SizedBox(height: 16),
                // 數據表格
                DataTable(
                  columns: const [
                    DataColumn(label: Text('日期')),
                    DataColumn(label: Text('收入')),
                    DataColumn(label: Text('訂單數')),
                  ],
                  rows: trend.map((data) {
                    return DataRow(cells: [
                      DataCell(Text('${data.date.month}/${data.date.day}')),
                      DataCell(Text('\$${data.revenue.toStringAsFixed(0)}')),
                      DataCell(Text(data.orders.toString())),
                    ]);
                  }).toList(),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildUserGrowth(List<UserGrowthData> growth, BuildContext context) {
    if (growth.isEmpty) {
      return _buildEmptySection('用戶增長', '暫無用戶增長數據');
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          '用戶增長 (最近30天)',
          style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              children: [
                // 分組條形圖
                SizedBox(
                  height: 200,
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: growth.map((data) {
                      final maxUsers = growth
                          .map((d) => [d.suppliers, d.leaders, d.consumers]
                              .fold(
                                  0, (max, count) => count > max ? count : max))
                          .fold(0, (max, count) => count > max ? count : max)
                          .toDouble();

                      final supplierHeight = maxUsers > 0
                          ? (data.suppliers / maxUsers * 150.0)
                          : 0.0;
                      final leaderHeight = maxUsers > 0
                          ? (data.leaders / maxUsers * 150.0)
                          : 0.0;
                      final consumerHeight = maxUsers > 0
                          ? (data.consumers / maxUsers * 150.0)
                          : 0.0;

                      return Expanded(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 4.0),
                          child: Column(
                            children: [
                              Row(
                                children: [
                                  Expanded(
                                    child: Container(
                                      height: supplierHeight,
                                      decoration: BoxDecoration(
                                        color: Colors.blue,
                                        borderRadius: BorderRadius.circular(2),
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 1),
                                  Expanded(
                                    child: Container(
                                      height: leaderHeight,
                                      decoration: BoxDecoration(
                                        color: Colors.green,
                                        borderRadius: BorderRadius.circular(2),
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 1),
                                  Expanded(
                                    child: Container(
                                      height: consumerHeight,
                                      decoration: BoxDecoration(
                                        color: Colors.purple,
                                        borderRadius: BorderRadius.circular(2),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Text(
                                '${data.date.day}/${data.date.month}',
                                style: const TextStyle(fontSize: 10),
                                textAlign: TextAlign.center,
                              ),
                            ],
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
                const SizedBox(height: 16),
                // 圖例
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    _buildLegendItem('供應商', Colors.blue),
                    const SizedBox(width: 16),
                    _buildLegendItem('團購主', Colors.green),
                    const SizedBox(width: 16),
                    _buildLegendItem('消費者', Colors.purple),
                  ],
                ),
                const SizedBox(height: 16),
                // 數據表格
                DataTable(
                  columns: const [
                    DataColumn(label: Text('日期')),
                    DataColumn(label: Text('供應商')),
                    DataColumn(label: Text('團購主')),
                    DataColumn(label: Text('消費者')),
                  ],
                  rows: growth.map((data) {
                    return DataRow(cells: [
                      DataCell(Text('${data.date.month}/${data.date.day}')),
                      DataCell(Text(data.suppliers.toString())),
                      DataCell(Text(data.leaders.toString())),
                      DataCell(Text(data.consumers.toString())),
                    ]);
                  }).toList(),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildLegendItem(String label, Color color) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 16,
          height: 16,
          color: color,
        ),
        const SizedBox(width: 8),
        Text(label),
      ],
    );
  }

  Widget _buildEmptySection(String title, String message) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(32.0),
            child: Center(
              child: Text(
                message,
                style: TextStyle(
                  fontSize: 16,
                  color: Colors.grey[600],
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildLastUpdated(DateTime lastUpdated) {
    return Card(
      color: Colors.grey[50],
      child: Padding(
        padding: const EdgeInsets.all(12.0),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.info_outline, size: 16, color: Colors.grey),
            const SizedBox(width: 8),
            Text(
              '數據更新時間: ${_formatDateTime(lastUpdated)}',
              style: const TextStyle(color: Colors.grey),
            ),
          ],
        ),
      ),
    );
  }

  String _formatDateTime(DateTime dateTime) {
    return '${dateTime.year}/${dateTime.month.toString().padLeft(2, '0')}/${dateTime.day.toString().padLeft(2, '0')} ${dateTime.hour.toString().padLeft(2, '0')}:${dateTime.minute.toString().padLeft(2, '0')}';
  }
}
