import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:shared_lib/shared_lib.dart';
import '../../../../core/providers/core_providers.dart';

/// 供應商平台手續費記錄
class PlatformFeeRecord {
  final String id;
  final DateTime created;
  final String userType; // "supplier" 或 "leader"
  final String userId;
  final double feeAmount;
  final double feeRate;
  final double orderTotal;
  final String billingMonth; // YYYY-MM
  final String status; // "pending", "paid", "overdue"
  final String? relatedOrderId;
  final String? relatedProductId;

  PlatformFeeRecord({
    required this.id,
    required this.created,
    required this.userType,
    required this.userId,
    required this.feeAmount,
    required this.feeRate,
    required this.orderTotal,
    required this.billingMonth,
    required this.status,
    this.relatedOrderId,
    this.relatedProductId,
  });

  factory PlatformFeeRecord.fromRecord(RecordModel record) {
    return PlatformFeeRecord(
      id: record.id,
      created: DateTime.parse(record.getStringValue('created') ?? ''),
      userType: record.getStringValue('user_type') ?? '',
      userId: record.getStringValue('user_id') ?? '',
      feeAmount: record.getDoubleValue('fee_amount') ?? 0.0,
      feeRate: record.getDoubleValue('fee_rate') ?? 0.0,
      orderTotal: record.getDoubleValue('order_total') ?? 0.0,
      billingMonth: record.getStringValue('billing_month') ?? '',
      status: record.getStringValue('status') ?? 'pending',
      relatedOrderId: record.getStringValue('related_order_id'),
      relatedProductId: record.getStringValue('related_product_id'),
    );
  }
}

/// 月度帳單統計
class BillingSummary {
  final String billingMonth;
  final int totalOrders;
  final double totalRevenue;
  final double totalFees;
  final String status;

  BillingSummary({
    required this.billingMonth,
    required this.totalOrders,
    required this.totalRevenue,
    required this.totalFees,
    required this.status,
  });
}

/// 供應商平台手續費 Provider
final platformFeesProvider =
    FutureProvider<List<PlatformFeeRecord>>((ref) async {
  final pbService = ref.watch(pbServiceProvider);
  final authService = ref.watch(authServiceProvider);

  final currentUser = authService.currentUser;
  if (currentUser == null) return [];

  final supplierId = currentUser.id;
  final filter = 'user_type = "supplier" && user_id = "$supplierId"';

  final records = await pbService.getList(
    'platform_fees',
    filter: filter,
    sort: '-billing_month,-created',
    page: 1,
  );

  return records.map((record) => PlatformFeeRecord.fromRecord(record)).toList();
});

/// 供應商月度帳單統計 Provider
final billingSummaryProvider =
    FutureProvider<List<BillingSummary>>((ref) async {
  final pbService = ref.watch(pbServiceProvider);
  final authService = ref.watch(authServiceProvider);

  final currentUser = authService.currentUser;
  if (currentUser == null) return [];

  final supplierId = currentUser.id;
  final filter = 'user_type = "supplier" && user_id = "$supplierId"';

  final records = await pbService.getList(
    'platform_fees',
    filter: filter,
    sort: '-billing_month',
    page: 1,
  );

  // 按月份分組統計
  final Map<String, List<PlatformFeeRecord>> grouped = {};
  final feeRecords =
      records.map((r) => PlatformFeeRecord.fromRecord(r)).toList();

  for (final fee in feeRecords) {
    grouped.putIfAbsent(fee.billingMonth, () => []).add(fee);
  }

  return grouped.entries.map((entry) {
    final fees = entry.value;
    final totalOrders = fees.length;
    final totalRevenue = fees.fold(0.0, (sum, fee) => sum + fee.orderTotal);
    final totalFees = fees.fold(0.0, (sum, fee) => sum + fee.feeAmount);

    // 檢查是否有未支付的費用
    final hasPending = fees.any((fee) => fee.status == 'pending');
    final hasOverdue = fees.any((fee) => fee.status == 'overdue');
    final status = hasOverdue ? 'overdue' : (hasPending ? 'pending' : 'paid');

    return BillingSummary(
      billingMonth: entry.key,
      totalOrders: totalOrders,
      totalRevenue: totalRevenue,
      totalFees: totalFees,
      status: status,
    );
  }).toList();
});

/// 供應商營收統計 Provider（最近 30 天）
final revenueStatsProvider = FutureProvider<Map<String, dynamic>>((ref) async {
  final pbService = ref.watch(pbServiceProvider);
  final authService = ref.watch(authServiceProvider);

  final currentUser = authService.currentUser;
  if (currentUser == null) return {};

  final supplierId = currentUser.id;
  final thirtyDaysAgo = DateTime.now().subtract(const Duration(days: 30));
  final filter =
      'user_type = "supplier" && user_id = "$supplierId" && created >= "${thirtyDaysAgo.toIso8601String()}"';

  final records = await pbService.getList(
    'platform_fees',
    filter: filter,
    sort: '-created',
    page: 1,
  );

  final feeRecords =
      records.map((r) => PlatformFeeRecord.fromRecord(r)).toList();

  final totalRevenue = feeRecords.fold(0.0, (sum, fee) => sum + fee.orderTotal);
  final totalFees = feeRecords.fold(0.0, (sum, fee) => sum + fee.feeAmount);
  final netRevenue = totalRevenue - totalFees;

  return {
    'totalRevenue': totalRevenue,
    'totalFees': totalFees,
    'netRevenue': netRevenue,
    'feeRate': feeRecords.isNotEmpty ? feeRecords.first.feeRate * 100 : 0.0,
    'transactionCount': feeRecords.length,
  };
});
