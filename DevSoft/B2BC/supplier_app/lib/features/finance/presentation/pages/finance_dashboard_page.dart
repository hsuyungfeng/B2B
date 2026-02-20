import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import '../../../../../core/providers/core_providers.dart';
import '../../providers/finance_provider.dart';

/// 供應商財務儀表板頁面
class FinanceDashboardPage extends ConsumerWidget {
  const FinanceDashboardPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final revenueStatsAsync = ref.watch(revenueStatsProvider);
    final billingSummaryAsync = ref.watch(billingSummaryProvider);
    final platformFeesAsync = ref.watch(platformFeesProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('財務管理'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () {
              ref.invalidate(revenueStatsProvider);
              ref.invalidate(billingSummaryProvider);
              ref.invalidate(platformFeesProvider);
            },
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(revenueStatsProvider);
          ref.invalidate(billingSummaryProvider);
          ref.invalidate(platformFeesProvider);
        },
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // 營收統計卡片
              _buildRevenueStatsCard(revenueStatsAsync, context),
              const SizedBox(height: 16),
              // 帳單摘要卡片
              _buildBillingSummaryCard(billingSummaryAsync, context),
              const SizedBox(height: 16),
              // 手續費明細標題
              const Text(
                '手續費明細',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 8),
              // 手續費列表
              _buildPlatformFeesList(platformFeesAsync, context),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildRevenueStatsCard(
      AsyncValue<Map<String, dynamic>> revenueStatsAsync,
      BuildContext context) {
    return Card(
      elevation: 4,
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: revenueStatsAsync.when(
          data: (stats) {
            if (stats.isEmpty) {
              return const Center(
                child: Text('無近期營收數據'),
              );
            }

            final currencyFormat = NumberFormat.currency(
              locale: 'zh_TW',
              symbol: 'NT\$',
              decimalDigits: 0,
            );

            return Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  '最近 30 天營收統計',
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    _buildStatItem(
                      '總營收',
                      currencyFormat.format(stats['totalRevenue'] ?? 0),
                      Colors.green,
                    ),
                    _buildStatItem(
                      '手續費',
                      currencyFormat.format(stats['totalFees'] ?? 0),
                      Colors.orange,
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    _buildStatItem(
                      '淨收入',
                      currencyFormat.format(stats['netRevenue'] ?? 0),
                      Colors.blue,
                    ),
                    _buildStatItem(
                      '費率',
                      '${(stats['feeRate'] ?? 0).toStringAsFixed(1)}%',
                      Colors.grey,
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(
                  '交易筆數：${stats['transactionCount'] ?? 0}',
                  style: const TextStyle(color: Colors.grey),
                ),
              ],
            );
          },
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (error, stack) => Center(
            child: Text('載入失敗: $error'),
          ),
        ),
      ),
    );
  }

  Widget _buildStatItem(String title, String value, Color color) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: const TextStyle(color: Colors.grey, fontSize: 14),
        ),
        const SizedBox(height: 4),
        Text(
          value,
          style: TextStyle(
            fontSize: 20,
            fontWeight: FontWeight.bold,
            color: color,
          ),
        ),
      ],
    );
  }

  Widget _buildBillingSummaryCard(
      AsyncValue<List<BillingSummary>> billingSummaryAsync,
      BuildContext context) {
    return Card(
      elevation: 4,
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: billingSummaryAsync.when(
          data: (summaries) {
            if (summaries.isEmpty) {
              return const Center(
                child: Text('無帳單數據'),
              );
            }

            final currencyFormat = NumberFormat.currency(
              locale: 'zh_TW',
              symbol: 'NT\$',
              decimalDigits: 0,
            );

            return Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  '月度帳單摘要',
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 16),
                ...summaries.take(3).map((summary) {
                  return _buildBillingSummaryItem(summary, currencyFormat);
                }).toList(),
                if (summaries.length > 3)
                  TextButton(
                    onPressed: () {
                      // 導航到完整帳單頁面
                      // TODO: 實作完整帳單頁面導航
                    },
                    child: const Text('查看更多帳單'),
                  ),
              ],
            );
          },
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (error, stack) => Center(
            child: Text('載入失敗: $error'),
          ),
        ),
      ),
    );
  }

  Widget _buildBillingSummaryItem(
      BillingSummary summary, NumberFormat currencyFormat) {
    Color statusColor;
    String statusText;
    switch (summary.status) {
      case 'paid':
        statusColor = Colors.green;
        statusText = '已支付';
        break;
      case 'pending':
        statusColor = Colors.orange;
        statusText = '待支付';
        break;
      case 'overdue':
        statusColor = Colors.red;
        statusText = '逾期';
        break;
      default:
        statusColor = Colors.grey;
        statusText = summary.status;
    }

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        border: Border.all(color: Colors.grey.shade300),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${summary.billingMonth} 帳單',
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 16,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  '${summary.totalOrders} 筆訂單',
                  style: const TextStyle(color: Colors.grey),
                ),
              ],
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                currencyFormat.format(summary.totalRevenue),
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(height: 4),
              Row(
                children: [
                  Container(
                    width: 8,
                    height: 8,
                    decoration: BoxDecoration(
                      color: statusColor,
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 4),
                  Text(
                    statusText,
                    style: TextStyle(color: statusColor),
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildPlatformFeesList(
      AsyncValue<List<PlatformFeeRecord>> platformFeesAsync,
      BuildContext context) {
    return platformFeesAsync.when(
      data: (fees) {
        if (fees.isEmpty) {
          return const Card(
            child: Padding(
              padding: EdgeInsets.all(32.0),
              child: Center(
                child: Text('無手續費記錄'),
              ),
            ),
          );
        }

        final currencyFormat = NumberFormat.currency(
          locale: 'zh_TW',
          symbol: 'NT\$',
          decimalDigits: 0,
        );
        final dateFormat = DateFormat('yyyy/MM/dd HH:mm');

        return ListView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: fees.length,
          itemBuilder: (context, index) {
            final fee = fees[index];
            return Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                contentPadding: const EdgeInsets.all(12),
                title: Text(
                  '${fee.billingMonth} 手續費',
                  style: const TextStyle(fontWeight: FontWeight.bold),
                ),
                subtitle: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const SizedBox(height: 4),
                    Text('訂單總額: ${currencyFormat.format(fee.orderTotal)}'),
                    Text('費率: ${(fee.feeRate * 100).toStringAsFixed(1)}%'),
                    Text('狀態: ${_getStatusText(fee.status)}'),
                    Text('產生時間: ${dateFormat.format(fee.created)}'),
                  ],
                ),
                trailing: Text(
                  currencyFormat.format(fee.feeAmount),
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                    color: fee.status == 'overdue' ? Colors.red : Colors.green,
                  ),
                ),
              ),
            );
          },
        );
      },
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (error, stack) => Center(
        child: Text('載入失敗: $error'),
      ),
    );
  }

  String _getStatusText(String status) {
    switch (status) {
      case 'pending':
        return '待支付';
      case 'paid':
        return '已支付';
      case 'overdue':
        return '逾期';
      default:
        return status;
    }
  }
}
