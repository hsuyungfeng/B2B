import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:shared_lib/shared_lib.dart';

import '../data/models/analytics_model.dart';

class AnalyticsState {
  final TimeRange selectedTimeRange;
  final List<SalesData> salesData;
  final List<ProductPerformance> topProducts;
  final List<GroupPerformance> groupPerformance;
  final bool isLoading;
  final String? error;

  AnalyticsState({
    TimeRange? selectedTimeRange,
    List<SalesData>? salesData,
    List<ProductPerformance>? topProducts,
    List<GroupPerformance>? groupPerformance,
    bool? isLoading,
    String? error,
  })  : selectedTimeRange = selectedTimeRange ?? TimeRange.thisMonth,
        salesData = salesData ?? const [],
        topProducts = topProducts ?? const [],
        groupPerformance = groupPerformance ?? const [],
        isLoading = isLoading ?? false,
        error = error;

  AnalyticsState copyWith({
    TimeRange? selectedTimeRange,
    List<SalesData>? salesData,
    List<ProductPerformance>? topProducts,
    List<GroupPerformance>? groupPerformance,
    bool? isLoading,
    String? error,
  }) {
    return AnalyticsState(
      selectedTimeRange: selectedTimeRange ?? this.selectedTimeRange,
      salesData: salesData ?? this.salesData,
      topProducts: topProducts ?? this.topProducts,
      groupPerformance: groupPerformance ?? this.groupPerformance,
      isLoading: isLoading ?? this.isLoading,
      error: error ?? this.error,
    );
  }

  double get totalRevenue {
    return salesData.fold(0.0, (sum, data) => sum + data.revenue);
  }

  double get totalProfit {
    return salesData.fold(0.0, (sum, data) => sum + data.profit);
  }

  int get totalOrders {
    return salesData.fold(0, (sum, data) => sum + data.orderCount);
  }

  int get totalProductsSold {
    return salesData.fold(0, (sum, data) => sum + data.productCount);
  }

  double get averageOrderValue {
    return totalOrders > 0 ? totalRevenue / totalOrders : 0;
  }

  double get profitMargin {
    return totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;
  }
}

class AnalyticsNotifier extends StateNotifier<AnalyticsState> {
  final Ref ref;
  final PbService pbService;

  AnalyticsNotifier(this.ref, this.pbService) : super(AnalyticsState());

  Future<void> loadAnalytics() async {
    try {
      state = state.copyWith(isLoading: true, error: null);

      final pb = PocketBase('http://localhost:8090');
      final currentUser = pb.authStore.record;
      if (currentUser == null) {
        throw Exception('請先登入');
      }

      final leaderId = currentUser.id;
      final timeRange = state.selectedTimeRange;

      // 載入銷售數據
      final salesData = await _loadSalesData(leaderId, timeRange);

      // 載入商品表現
      final topProducts = await _loadTopProducts(leaderId, timeRange);

      // 載入團購群表現
      final groupPerformance = await _loadGroupPerformance(leaderId, timeRange);

      state = state.copyWith(
        salesData: salesData,
        topProducts: topProducts,
        groupPerformance: groupPerformance,
        isLoading: false,
      );
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  Future<List<SalesData>> _loadSalesData(
      String leaderId, TimeRange timeRange) async {
    try {
      // 這裡應該從 API 取得銷售數據
      // 暫時使用模擬數據
      return _generateMockSalesData(timeRange);
    } catch (e) {
      return [];
    }
  }

  Future<List<ProductPerformance>> _loadTopProducts(
      String leaderId, TimeRange timeRange) async {
    try {
      // 這裡應該從 API 取得商品表現數據
      // 暫時使用模擬數據
      return _generateMockTopProducts();
    } catch (e) {
      return [];
    }
  }

  Future<List<GroupPerformance>> _loadGroupPerformance(
      String leaderId, TimeRange timeRange) async {
    try {
      // 這裡應該從 API 取得團購群表現數據
      // 暫時使用模擬數據
      return _generateMockGroupPerformance();
    } catch (e) {
      return [];
    }
  }

  void setTimeRange(TimeRange timeRange) {
    state = state.copyWith(selectedTimeRange: timeRange);
    loadAnalytics();
  }

  List<SalesData> _generateMockSalesData(TimeRange timeRange) {
    final days = timeRange.endDate.difference(timeRange.startDate).inDays + 1;
    final data = <SalesData>[];

    for (var i = 0; i < days; i++) {
      final date = timeRange.startDate.add(Duration(days: i));
      final revenue = 1000 + (i * 200).toDouble();
      final profit = revenue * 0.3;
      final orderCount = 5 + i;
      final productCount = orderCount * 2;

      data.add(SalesData(
        date: date,
        revenue: revenue,
        profit: profit,
        orderCount: orderCount,
        productCount: productCount,
      ));
    }

    return data;
  }

  List<ProductPerformance> _generateMockTopProducts() {
    return [
      ProductPerformance(
        productId: '1',
        productTitle: '有機蘋果',
        soldCount: 150,
        revenue: 7500,
        profit: 2250,
        profitRate: 30,
      ),
      ProductPerformance(
        productId: '2',
        productTitle: '新鮮雞蛋',
        soldCount: 120,
        revenue: 6000,
        profit: 1800,
        profitRate: 30,
      ),
      ProductPerformance(
        productId: '3',
        productTitle: '有機蔬菜箱',
        soldCount: 80,
        revenue: 16000,
        profit: 4800,
        profitRate: 30,
      ),
      ProductPerformance(
        productId: '4',
        productTitle: '手工麵包',
        soldCount: 90,
        revenue: 4500,
        profit: 1350,
        profitRate: 30,
      ),
      ProductPerformance(
        productId: '5',
        productTitle: '本地蜂蜜',
        soldCount: 60,
        revenue: 9000,
        profit: 2700,
        profitRate: 30,
      ),
    ];
  }

  List<GroupPerformance> _generateMockGroupPerformance() {
    return [
      GroupPerformance(
        groupId: '1',
        groupName: '社區媽媽團',
        memberCount: 50,
        orderCount: 120,
        revenue: 24000,
        profit: 7200,
      ),
      GroupPerformance(
        groupId: '2',
        groupName: '公司同事團',
        memberCount: 30,
        orderCount: 80,
        revenue: 16000,
        profit: 4800,
      ),
      GroupPerformance(
        groupId: '3',
        groupName: '學校家長團',
        memberCount: 40,
        orderCount: 100,
        revenue: 20000,
        profit: 6000,
      ),
      GroupPerformance(
        groupId: '4',
        groupName: '鄰里團購',
        memberCount: 25,
        orderCount: 60,
        revenue: 12000,
        profit: 3600,
      ),
      GroupPerformance(
        groupId: '5',
        groupName: '親友團',
        memberCount: 20,
        orderCount: 50,
        revenue: 10000,
        profit: 3000,
      ),
    ];
  }
}

final analyticsProvider =
    StateNotifierProvider<AnalyticsNotifier, AnalyticsState>((ref) {
  final pb = PocketBase('http://localhost:8090');
  final pbService = PbService(pb);
  return AnalyticsNotifier(ref, pbService);
});
