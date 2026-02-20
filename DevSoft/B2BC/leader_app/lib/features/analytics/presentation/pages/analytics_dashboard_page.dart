import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';

import '../../providers/analytics_provider.dart';
import '../../data/models/analytics_model.dart';

class AnalyticsDashboardPage extends ConsumerStatefulWidget {
  const AnalyticsDashboardPage({super.key});

  @override
  ConsumerState<AnalyticsDashboardPage> createState() =>
      _AnalyticsDashboardPageState();
}

class _AnalyticsDashboardPageState
    extends ConsumerState<AnalyticsDashboardPage> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(analyticsProvider.notifier).loadAnalytics();
    });
  }

  @override
  Widget build(BuildContext context) {
    final analyticsState = ref.watch(analyticsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('銷售分析'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () =>
                ref.read(analyticsProvider.notifier).loadAnalytics(),
          ),
        ],
      ),
      body: _buildBody(analyticsState),
    );
  }

  Widget _buildBody(AnalyticsState state) {
    if (state.isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    if (state.error != null) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text('錯誤: ${state.error}'),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () =>
                  ref.read(analyticsProvider.notifier).loadAnalytics(),
              child: const Text('重試'),
            ),
          ],
        ),
      );
    }

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _buildTimeRangeSelector(state),
          const SizedBox(height: 24),
          _buildSummaryCards(state),
          const SizedBox(height: 24),
          _buildSalesChart(state),
          const SizedBox(height: 24),
          _buildTopProducts(state),
          const SizedBox(height: 24),
          _buildGroupPerformance(state),
        ],
      ),
    );
  }

  Widget _buildTimeRangeSelector(AnalyticsState state) {
    final timeRanges = TimeRange.allRanges;

    return SizedBox(
      height: 50,
      child: ListView.builder(
        scrollDirection: Axis.horizontal,
        itemCount: timeRanges.length,
        itemBuilder: (context, index) {
          final timeRange = timeRanges[index];
          final isSelected = state.selectedTimeRange.label == timeRange.label;

          return Padding(
            padding: const EdgeInsets.only(right: 8),
            child: ChoiceChip(
              label: Text(timeRange.label),
              selected: isSelected,
              onSelected: (selected) {
                if (selected) {
                  ref.read(analyticsProvider.notifier).setTimeRange(timeRange);
                }
              },
            ),
          );
        },
      ),
    );
  }

  Widget _buildSummaryCards(AnalyticsState state) {
    return GridView.count(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      crossAxisCount: 2,
      crossAxisSpacing: 16,
      mainAxisSpacing: 16,
      childAspectRatio: 1.5,
      children: [
        _buildSummaryCard(
          '總營收',
          '\$${state.totalRevenue.toStringAsFixed(0)}',
          Colors.green,
          Icons.monetization_on,
        ),
        _buildSummaryCard(
          '總利潤',
          '\$${state.totalProfit.toStringAsFixed(0)}',
          Colors.blue,
          Icons.trending_up,
        ),
        _buildSummaryCard(
          '總訂單',
          '${state.totalOrders}',
          Colors.orange,
          Icons.shopping_cart,
        ),
        _buildSummaryCard(
          '平均訂單價值',
          '\$${state.averageOrderValue.toStringAsFixed(0)}',
          Colors.purple,
          Icons.attach_money,
        ),
        _buildSummaryCard(
          '利潤率',
          '${state.profitMargin.toStringAsFixed(1)}%',
          Colors.teal,
          Icons.percent,
        ),
        _buildSummaryCard(
          '總銷量',
          '${state.totalProductsSold}',
          Colors.red,
          Icons.inventory,
        ),
      ],
    );
  }

  Widget _buildSummaryCard(
      String title, String value, Color color, IconData icon) {
    return Card(
      elevation: 2,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(
              children: [
                Icon(icon, color: color, size: 24),
                const SizedBox(width: 8),
                Text(
                  title,
                  style: const TextStyle(
                    fontSize: 14,
                    color: Colors.grey,
                  ),
                ),
              ],
            ),
            Text(
              value,
              style: TextStyle(
                fontSize: 24,
                fontWeight: FontWeight.bold,
                color: color,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSalesChart(AnalyticsState state) {
    double maxRevenue = 0.0;
    double maxProfit = 0.0;

    for (final product in state.topProducts) {
      if (product.revenue > maxRevenue) maxRevenue = product.revenue;
      if (product.profit > maxProfit) maxProfit = product.profit;
    }

    final maxValue = maxRevenue > maxProfit ? maxRevenue : maxProfit;

    return Card(
      elevation: 2,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              '銷售趨勢',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 16),
            SizedBox(
              height: 300,
              child: Column(
                children: [
                  Expanded(
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: state.salesData.map((data) {
                        final revenueHeight = maxValue > 0
                            ? (data.revenue / maxValue) * 200
                            : 0.0;
                        final profitHeight =
                            maxValue > 0 ? (data.profit / maxValue) * 200 : 0.0;

                        return Expanded(
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 4),
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.end,
                              children: [
                                Container(
                                  height: revenueHeight,
                                  width: 20,
                                  decoration: BoxDecoration(
                                    color: Colors.green,
                                    borderRadius: BorderRadius.circular(4),
                                  ),
                                  margin: const EdgeInsets.only(bottom: 2),
                                ),
                                Container(
                                  height: profitHeight,
                                  width: 20,
                                  decoration: BoxDecoration(
                                    color: Colors.blue,
                                    borderRadius: BorderRadius.circular(4),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                  ),
                  const SizedBox(height: 8),
                  SizedBox(
                    height: 30,
                    child: Row(
                      children: state.salesData.map((data) {
                        return Expanded(
                          child: Text(
                            DateFormat('MM/dd').format(data.date),
                            textAlign: TextAlign.center,
                            style: const TextStyle(fontSize: 10),
                          ),
                        );
                      }).toList(),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(
                        width: 12,
                        height: 12,
                        color: Colors.green,
                        margin: const EdgeInsets.only(right: 4),
                      ),
                      const Text('營收', style: TextStyle(fontSize: 12)),
                      const SizedBox(width: 16),
                      Container(
                        width: 12,
                        height: 12,
                        color: Colors.blue,
                        margin: const EdgeInsets.only(right: 4),
                      ),
                      const Text('利潤', style: TextStyle(fontSize: 12)),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTopProducts(AnalyticsState state) {
    double maxRevenue = 0.0;
    double maxProfit = 0.0;

    if (state.topProducts.isNotEmpty) {
      maxRevenue = state.topProducts
          .map((e) => e.revenue)
          .reduce((a, b) => a > b ? a : b);
      maxProfit = state.topProducts
          .map((e) => e.profit)
          .reduce((a, b) => a > b ? a : b);
    }

    final maxValue = maxRevenue > maxProfit ? maxRevenue : maxProfit;

    return Card(
      elevation: 2,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              '熱門商品',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 16),
            SizedBox(
              height: 300,
              child: Column(
                children: [
                  Expanded(
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: state.topProducts.map((product) {
                        final revenueHeight = maxValue > 0
                            ? (product.revenue / maxValue) * 200.0
                            : 0.0;
                        final profitHeight = maxValue > 0
                            ? (product.profit / maxValue) * 200.0
                            : 0.0;

                        return Expanded(
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 4),
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.end,
                              children: [
                                Container(
                                  height: revenueHeight,
                                  width: 20,
                                  decoration: BoxDecoration(
                                    color: Colors.green,
                                    borderRadius: BorderRadius.circular(4),
                                  ),
                                  margin: const EdgeInsets.only(bottom: 2),
                                ),
                                Container(
                                  height: profitHeight,
                                  width: 20,
                                  decoration: BoxDecoration(
                                    color: Colors.blue,
                                    borderRadius: BorderRadius.circular(4),
                                  ),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  product.productTitle.length > 8
                                      ? '${product.productTitle.substring(0, 8)}...'
                                      : product.productTitle,
                                  textAlign: TextAlign.center,
                                  style: const TextStyle(fontSize: 10),
                                  maxLines: 2,
                                ),
                              ],
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(
                        width: 12,
                        height: 12,
                        color: Colors.green,
                        margin: const EdgeInsets.only(right: 4),
                      ),
                      const Text('營收', style: TextStyle(fontSize: 12)),
                      const SizedBox(width: 16),
                      Container(
                        width: 12,
                        height: 12,
                        color: Colors.blue,
                        margin: const EdgeInsets.only(right: 4),
                      ),
                      const Text('利潤', style: TextStyle(fontSize: 12)),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildGroupPerformance(AnalyticsState state) {
    return Card(
      elevation: 2,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              '團購群表現',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 16),
            Table(
              border: TableBorder.all(color: Colors.grey[300]!),
              columnWidths: const {
                0: FlexColumnWidth(2),
                1: FlexColumnWidth(1),
                2: FlexColumnWidth(1),
                3: FlexColumnWidth(1),
                4: FlexColumnWidth(1),
              },
              children: [
                TableRow(
                  decoration: BoxDecoration(color: Colors.grey[100]),
                  children: const [
                    Padding(
                      padding: EdgeInsets.all(8),
                      child: Text(
                        '團購群',
                        style: TextStyle(fontWeight: FontWeight.bold),
                      ),
                    ),
                    Padding(
                      padding: EdgeInsets.all(8),
                      child: Text(
                        '成員數',
                        style: TextStyle(fontWeight: FontWeight.bold),
                        textAlign: TextAlign.center,
                      ),
                    ),
                    Padding(
                      padding: EdgeInsets.all(8),
                      child: Text(
                        '訂單數',
                        style: TextStyle(fontWeight: FontWeight.bold),
                        textAlign: TextAlign.center,
                      ),
                    ),
                    Padding(
                      padding: EdgeInsets.all(8),
                      child: Text(
                        '營收',
                        style: TextStyle(fontWeight: FontWeight.bold),
                        textAlign: TextAlign.center,
                      ),
                    ),
                    Padding(
                      padding: EdgeInsets.all(8),
                      child: Text(
                        '利潤',
                        style: TextStyle(fontWeight: FontWeight.bold),
                        textAlign: TextAlign.center,
                      ),
                    ),
                  ],
                ),
                ...state.groupPerformance.map((group) {
                  return TableRow(
                    children: [
                      Padding(
                        padding: const EdgeInsets.all(8),
                        child: Text(group.groupName),
                      ),
                      Padding(
                        padding: const EdgeInsets.all(8),
                        child: Text(
                          group.memberCount.toString(),
                          textAlign: TextAlign.center,
                        ),
                      ),
                      Padding(
                        padding: const EdgeInsets.all(8),
                        child: Text(
                          group.orderCount.toString(),
                          textAlign: TextAlign.center,
                        ),
                      ),
                      Padding(
                        padding: const EdgeInsets.all(8),
                        child: Text(
                          '\$${group.revenue.toStringAsFixed(0)}',
                          textAlign: TextAlign.center,
                          style: const TextStyle(color: Colors.green),
                        ),
                      ),
                      Padding(
                        padding: const EdgeInsets.all(8),
                        child: Text(
                          '\$${group.profit.toStringAsFixed(0)}',
                          textAlign: TextAlign.center,
                          style: const TextStyle(color: Colors.blue),
                        ),
                      ),
                    ],
                  );
                }).toList(),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
