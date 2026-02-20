import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:shared_lib/shared_lib.dart';
import '../../../features/auth/providers/auth_provider.dart';

class OrdersState {
  final List<B2COrder> orders;
  final bool isLoading;
  final String? error;
  final String? filterStatus;
  final String? searchQuery;

  const OrdersState({
    this.orders = const [],
    this.isLoading = false,
    this.error,
    this.filterStatus,
    this.searchQuery,
  });

  OrdersState copyWith({
    List<B2COrder>? orders,
    bool? isLoading,
    String? error,
    String? filterStatus,
    String? searchQuery,
  }) {
    return OrdersState(
      orders: orders ?? this.orders,
      isLoading: isLoading ?? this.isLoading,
      error: error ?? this.error,
      filterStatus: filterStatus ?? this.filterStatus,
      searchQuery: searchQuery ?? this.searchQuery,
    );
  }

  /// 取得不同狀態的訂單數量
  Map<String, int> get statusCounts {
    final counts = <String, int>{
      'pending': 0,
      'confirmed': 0,
      'processing': 0,
      'shipped': 0,
      'delivered': 0,
      'cancelled': 0,
    };

    for (final order in orders) {
      counts[order.status] = (counts[order.status] ?? 0) + 1;
    }

    return counts;
  }

  /// 取得今日訂單
  List<B2COrder> get todayOrders {
    final today = DateTime.now();
    return orders.where((order) {
      return order.createdAt.year == today.year &&
          order.createdAt.month == today.month &&
          order.createdAt.day == today.day;
    }).toList();
  }

  /// 取得待處理訂單
  List<B2COrder> get pendingOrders {
    return orders.where((order) => order.isPending).toList();
  }

  /// 取得進行中訂單
  List<B2COrder> get activeOrders {
    return orders
        .where((order) =>
            order.isConfirmed ||
            order.status == 'processing' ||
            order.status == 'shipped')
        .toList();
  }
}

class OrdersNotifier extends StateNotifier<OrdersState> {
  final PocketBase pb;
  final PbService pbService;
  final String leaderId;

  OrdersNotifier(this.pb, this.leaderId)
      : pbService = PbService(pb),
        super(const OrdersState());

  Future<void> loadOrders() async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      // 從 B2C 訂單集合中取得訂單，篩選當前團購主的訂單
      final filter = 'leader_id = "$leaderId"';
      final records = await pbService.getList(
        'b2c_orders',
        filter: filter,
        sort: '-created',
      );

      final orders =
          records.map((record) => B2COrder.fromRecord(record)).toList();
      state = state.copyWith(orders: orders, isLoading: false);
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: '載入訂單失敗: $e',
      );
    }
  }

  Future<void> filterByStatus(String? status) async {
    state = state.copyWith(filterStatus: status, isLoading: true);
    try {
      String filter = 'leader_id = "$leaderId"';
      if (status != null) {
        filter += ' && status = "$status"';
      }
      if (state.searchQuery?.isNotEmpty == true) {
        filter +=
            ' && (product_title ~ "${state.searchQuery}" || customer_name ~ "${state.searchQuery}")';
      }

      final records = await pbService.getList(
        'b2c_orders',
        filter: filter,
        sort: '-created',
      );

      final orders =
          records.map((record) => B2COrder.fromRecord(record)).toList();
      state = state.copyWith(orders: orders, isLoading: false);
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: '篩選訂單失敗: $e',
      );
    }
  }

  Future<void> searchOrders(String query) async {
    state = state.copyWith(searchQuery: query, isLoading: true);
    try {
      String filter = 'leader_id = "$leaderId"';
      if (query.isNotEmpty) {
        filter +=
            ' && (product_title ~ "$query" || customer_name ~ "$query" || order_number ~ "$query")';
      }
      if (state.filterStatus != null) {
        filter += ' && status = "${state.filterStatus}"';
      }

      final records = await pbService.getList(
        'b2c_orders',
        filter: filter,
        sort: '-created',
      );

      final orders =
          records.map((record) => B2COrder.fromRecord(record)).toList();
      state = state.copyWith(orders: orders, isLoading: false);
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: '搜尋訂單失敗: $e',
      );
    }
  }

  Future<B2COrder> getOrderDetail(String orderId) async {
    try {
      final record = await pbService.getOne('b2c_orders', orderId);
      return B2COrder.fromRecord(record);
    } catch (e) {
      throw Exception('取得訂單詳情失敗: $e');
    }
  }

  Future<void> updateOrderStatus(String orderId, String newStatus,
      {String? notes}) async {
    try {
      final updateData = {
        'status': newStatus,
        'updated_at': DateTime.now().toIso8601String(),
      };

      if (notes != null) {
        updateData['status_notes'] = notes;
      }

      await pbService.update('b2c_orders', orderId, updateData);

      // 重新載入訂單
      await loadOrders();
    } catch (e) {
      throw Exception('更新訂單狀態失敗: $e');
    }
  }

  Future<void> createOrder({
    required String productId,
    required String productTitle,
    required int quantity,
    required double unitPrice,
    required String customerName,
    required String customerPhone,
    required String pickupLocation,
    required DateTime pickupDate,
    String? customerNotes,
  }) async {
    try {
      final orderNumber = 'GB${DateTime.now().millisecondsSinceEpoch}';

      final orderData = {
        'order_number': orderNumber,
        'product_id': productId,
        'product_title': productTitle,
        'quantity': quantity,
        'unit_price': unitPrice,
        'total_amount': quantity * unitPrice,
        'customer_name': customerName,
        'customer_phone': customerPhone,
        'pickup_location': pickupLocation,
        'pickup_date': pickupDate.toIso8601String(),
        'customer_notes': customerNotes,
        'leader_id': leaderId,
        'status': 'pending',
        'created_at': DateTime.now().toIso8601String(),
        'updated_at': DateTime.now().toIso8601String(),
      };

      await pbService.create('b2c_orders', orderData);

      // 重新載入訂單
      await loadOrders();
    } catch (e) {
      throw Exception('建立訂單失敗: $e');
    }
  }

  Future<void> cancelOrder(String orderId, String reason) async {
    try {
      await updateOrderStatus(orderId, 'cancelled', notes: reason);
    } catch (e) {
      throw Exception('取消訂單失敗: $e');
    }
  }

  Future<void> refresh() async {
    await loadOrders();
  }

  /// 取得訂單統計
  Future<Map<String, dynamic>> getOrderStats() async {
    try {
      // 今日訂單統計
      final todayFilter =
          'leader_id = "$leaderId" && created >= "${DateTime.now().toIso8601String().split('T')[0]}"';
      final todayRecords =
          await pbService.getList('b2c_orders', filter: todayFilter);

      // 本月訂單統計
      final firstDayOfMonth =
          DateTime(DateTime.now().year, DateTime.now().month, 1);
      final monthFilter =
          'leader_id = "$leaderId" && created >= "${firstDayOfMonth.toIso8601String()}"';
      final monthRecords =
          await pbService.getList('b2c_orders', filter: monthFilter);

      double todayRevenue = 0;
      double monthRevenue = 0;

      for (final record in todayRecords) {
        todayRevenue += record.getDoubleValue('total_amount') ?? 0;
      }

      for (final record in monthRecords) {
        monthRevenue += record.getDoubleValue('total_amount') ?? 0;
      }

      return {
        'today_count': todayRecords.length,
        'today_revenue': todayRevenue,
        'month_count': monthRecords.length,
        'month_revenue': monthRevenue,
        'pending_count': state.pendingOrders.length,
        'active_count': state.activeOrders.length,
      };
    } catch (e) {
      return {
        'today_count': 0,
        'today_revenue': 0,
        'month_count': 0,
        'month_revenue': 0,
        'pending_count': 0,
        'active_count': 0,
      };
    }
  }
}

final ordersProvider =
    StateNotifierProvider<OrdersNotifier, OrdersState>((ref) {
  // 需要從 auth provider 取得 leaderId
  final authState = ref.watch(authProvider);
  final leaderId = authState.currentUser?['id'] ?? '';

  final pb = PocketBase('http://localhost:8090');
  return OrdersNotifier(pb, leaderId);
});
