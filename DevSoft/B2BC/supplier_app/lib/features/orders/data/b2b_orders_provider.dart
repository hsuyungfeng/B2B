import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_lib/shared_lib.dart';
import '../../../core/providers/core_providers.dart';

/// 供應商的 B2B 訂單列表 Provider
final b2bOrdersProvider =
    FutureProvider.family<List<B2BOrder>, String?>((ref, productId) async {
  final pbService = ref.watch(pbServiceProvider);
  final authService = ref.watch(authServiceProvider);

  final currentUser = authService.currentUser;
  if (currentUser == null) return [];

  final supplierId = currentUser.id;

  // 建立篩選條件：訂單對應的商品必須屬於當前供應商
  String filter = 'product.supplier_id = "$supplierId"';

  if (productId != null && productId.isNotEmpty) {
    filter += ' && product_id = "$productId"';
  }

  final records = await pbService.getList(
    'b2b_orders',
    filter: filter,
    sort: '-created',
    page: 1,
  );

  return records.map((record) => B2BOrder.fromRecord(record)).toList();
});

/// 供應商的今日訂單 Provider（最近 24 小時）
final todayB2BOrdersProvider = FutureProvider<List<B2BOrder>>((ref) async {
  final pbService = ref.watch(pbServiceProvider);
  final authService = ref.watch(authServiceProvider);

  final currentUser = authService.currentUser;
  if (currentUser == null) return [];

  final supplierId = currentUser.id;
  final today = DateTime.now();
  final yesterday = today.subtract(const Duration(days: 1));
  final yesterdayStr = yesterday.toIso8601String();

  final filter =
      'product.supplier_id = "$supplierId" && created >= "$yesterdayStr"';

  final records = await pbService.getList(
    'b2b_orders',
    filter: filter,
    sort: '-created',
    page: 1,
  );

  return records.map((record) => B2BOrder.fromRecord(record)).toList();
});

/// 供應商的待處理訂單 Provider（狀態為 pending）
final pendingB2BOrdersProvider = FutureProvider<List<B2BOrder>>((ref) async {
  final pbService = ref.watch(pbServiceProvider);
  final authService = ref.watch(authServiceProvider);

  final currentUser = authService.currentUser;
  if (currentUser == null) return [];

  final supplierId = currentUser.id;

  final filter = 'product.supplier_id = "$supplierId" && status = "pending"';

  final records = await pbService.getList(
    'b2b_orders',
    filter: filter,
    sort: 'created',
    page: 1,
  );

  return records.map((record) => B2BOrder.fromRecord(record)).toList();
});

/// 供應商的已確認訂單 Provider（狀態為 confirmed）
final confirmedB2BOrdersProvider = FutureProvider<List<B2BOrder>>((ref) async {
  final pbService = ref.watch(pbServiceProvider);
  final authService = ref.watch(authServiceProvider);

  final currentUser = authService.currentUser;
  if (currentUser == null) return [];

  final supplierId = currentUser.id;

  final filter = 'product.supplier_id = "$supplierId" && status = "confirmed"';

  final records = await pbService.getList(
    'b2b_orders',
    filter: filter,
    sort: '-created',
    page: 1,
  );

  return records.map((record) => B2BOrder.fromRecord(record)).toList();
});

/// 供應商的已結標訂單 Provider（狀態為 completed）
final completedB2BOrdersProvider = FutureProvider<List<B2BOrder>>((ref) async {
  final pbService = ref.watch(pbServiceProvider);
  final authService = ref.watch(authServiceProvider);

  final currentUser = authService.currentUser;
  if (currentUser == null) return [];

  final supplierId = currentUser.id;

  final filter = 'product.supplier_id = "$supplierId" && status = "completed"';

  final records = await pbService.getList(
    'b2b_orders',
    filter: filter,
    sort: '-created',
    page: 1,
  );

  return records.map((record) => B2BOrder.fromRecord(record)).toList();
});

/// 供應商訂單統計 Provider
final b2bOrdersStatsProvider =
    FutureProvider<Map<String, dynamic>>((ref) async {
  final pbService = ref.watch(pbServiceProvider);
  final authService = ref.watch(authServiceProvider);

  final currentUser = authService.currentUser;
  if (currentUser == null) return {};

  final supplierId = currentUser.id;

  // 取得所有訂單
  final filter = 'product.supplier_id = "$supplierId"';
  final records = await pbService.getList(
    'b2b_orders',
    filter: filter,
    sort: '-created',
    page: 1,
  );

  final orders = records.map((record) => B2BOrder.fromRecord(record)).toList();

  // 計算統計數據
  int totalOrders = orders.length;
  int pendingOrders = orders.where((o) => o.status == 'pending').length;
  int confirmedOrders = orders.where((o) => o.status == 'confirmed').length;
  int completedOrders = orders.where((o) => o.status == 'completed').length;
  int cancelledOrders = orders.where((o) => o.status == 'cancelled').length;

  double totalRevenue = 0;
  double pendingRevenue = 0;
  double confirmedRevenue = 0;
  double completedRevenue = 0;

  for (final order in orders) {
    final amount = order.totalAmount;
    switch (order.status) {
      case 'pending':
        pendingRevenue += amount;
        break;
      case 'confirmed':
        confirmedRevenue += amount;
        break;
      case 'completed':
        completedRevenue += amount;
        break;
    }
    totalRevenue += amount;
  }

  return {
    'total_orders': totalOrders,
    'pending_orders': pendingOrders,
    'confirmed_orders': confirmedOrders,
    'completed_orders': completedOrders,
    'cancelled_orders': cancelledOrders,
    'total_revenue': totalRevenue,
    'pending_revenue': pendingRevenue,
    'confirmed_revenue': confirmedRevenue,
    'completed_revenue': completedRevenue,
  };
});

/// 更新訂單狀態 Provider
final updateOrderStatusProvider =
    FutureProvider.family<bool, Map<String, dynamic>>((ref, params) async {
  final pbService = ref.watch(pbServiceProvider);
  final orderId = params['order_id'] as String;
  final newStatus = params['status'] as String;

  try {
    await pbService.update('b2b_orders', orderId, {'status': newStatus});
    return true;
  } catch (e) {
    print('更新訂單狀態失敗: $e');
    return false;
  }
});

/// 取得訂單詳情 Provider
final b2bOrderDetailProvider =
    FutureProvider.family<B2BOrder?, String>((ref, orderId) async {
  final pbService = ref.watch(pbServiceProvider);
  final authService = ref.watch(authServiceProvider);

  final currentUser = authService.currentUser;
  if (currentUser == null) return null;

  try {
    final record = await pbService.getOne('b2b_orders', orderId);
    final order = B2BOrder.fromRecord(record);

    // 檢查訂單是否屬於當前供應商
    final productRecord =
        await pbService.getOne('b2b_products', order.productId);
    if (productRecord.getStringValue('supplier_id') != currentUser.id) {
      return null; // 無權限查看
    }

    return order;
  } catch (e) {
    print('取得訂單詳情失敗: $e');
    return null;
  }
});
