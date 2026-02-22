import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:shared_lib/services/pb_service.dart';
import 'package:admin_panel/core/providers/core_providers.dart';

/// 報表統計狀態
class ReportsState {
  final PlatformStats? platformStats;
  final List<TimeSeriesData> revenueTrend;
  final List<UserGrowthData> userGrowth;
  final bool isLoading;
  final String? error;
  final DateTime? selectedDateRangeStart;
  final DateTime? selectedDateRangeEnd;

  const ReportsState({
    this.platformStats,
    this.revenueTrend = const [],
    this.userGrowth = const [],
    this.isLoading = false,
    this.error,
    this.selectedDateRangeStart,
    this.selectedDateRangeEnd,
  });

  /// 複製並更新
  ReportsState copyWith({
    PlatformStats? platformStats,
    List<TimeSeriesData>? revenueTrend,
    List<UserGrowthData>? userGrowth,
    bool? isLoading,
    String? error,
    DateTime? selectedDateRangeStart,
    DateTime? selectedDateRangeEnd,
  }) {
    return ReportsState(
      platformStats: platformStats ?? this.platformStats,
      revenueTrend: revenueTrend ?? this.revenueTrend,
      userGrowth: userGrowth ?? this.userGrowth,
      isLoading: isLoading ?? this.isLoading,
      error: error ?? this.error,
      selectedDateRangeStart:
          selectedDateRangeStart ?? this.selectedDateRangeStart,
      selectedDateRangeEnd: selectedDateRangeEnd ?? this.selectedDateRangeEnd,
    );
  }

  @override
  String toString() {
    return 'ReportsState(platformStats: $platformStats, '
        'revenueTrend: ${revenueTrend.length}, userGrowth: ${userGrowth.length}, '
        'isLoading: $isLoading, error: $error)';
  }
}

/// 平台統計數據
class PlatformStats {
  final int suppliersCount;
  final int leadersCount;
  final int consumersCount;
  final int totalOrders;
  final double totalRevenue;
  final double platformFees;
  final DateTime lastUpdated;

  const PlatformStats({
    required this.suppliersCount,
    required this.leadersCount,
    required this.consumersCount,
    required this.totalOrders,
    required this.totalRevenue,
    required this.platformFees,
    required this.lastUpdated,
  });

  Map<String, dynamic> toJson() {
    return {
      'suppliersCount': suppliersCount,
      'leadersCount': leadersCount,
      'consumersCount': consumersCount,
      'totalOrders': totalOrders,
      'totalRevenue': totalRevenue,
      'platformFees': platformFees,
      'lastUpdated': lastUpdated.toIso8601String(),
    };
  }
}

/// 時間序列數據（用於圖表）
class TimeSeriesData {
  final DateTime date;
  final double revenue;
  final int orders;

  const TimeSeriesData({
    required this.date,
    required this.revenue,
    required this.orders,
  });

  Map<String, dynamic> toJson() {
    return {
      'date': date.toIso8601String(),
      'revenue': revenue,
      'orders': orders,
    };
  }
}

/// 用戶增長數據
class UserGrowthData {
  final DateTime date;
  final int suppliers;
  final int leaders;
  final int consumers;

  const UserGrowthData({
    required this.date,
    required this.suppliers,
    required this.leaders,
    required this.consumers,
  });

  Map<String, dynamic> toJson() {
    return {
      'date': date.toIso8601String(),
      'suppliers': suppliers,
      'leaders': leaders,
      'consumers': consumers,
    };
  }
}

/// 報表 Provider
class ReportsNotifier extends StateNotifier<ReportsState> {
  final PbService _pbService;

  ReportsNotifier(this._pbService) : super(const ReportsState());

  /// 載入報表數據
  Future<void> loadReports() async {
    try {
      state = state.copyWith(isLoading: true, error: null);

      // 平行載入所有統計數據
      final platformStats = await _getPlatformStats();
      final revenueTrend = await _getRevenueTrend();
      final userGrowth = await _getUserGrowth();

      state = state.copyWith(
        platformStats: platformStats,
        revenueTrend: revenueTrend,
        userGrowth: userGrowth,
        isLoading: false,
      );
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: '載入報表數據失敗: $e',
      );
    }
  }

  /// 獲取平台總統計
  Future<PlatformStats> _getPlatformStats() async {
    try {
      // 獲取各類型用戶數量
      final suppliers = await _pbService.getList('suppliers_auth',
          filter: 'status = "active"');
      final leaders =
          await _pbService.getList('leaders_auth', filter: 'status = "active"');
      final consumers = await _pbService.getList('consumers_auth',
          filter: 'status = "active"');

      // 獲取平台手續費總計
      final fees = await _pbService.getList('platform_fees');
      final totalFees = fees.fold(0.0, (sum, record) {
        final amount = record.getDoubleValue('fee_amount') ?? 0.0;
        return sum + amount;
      });

      // 獲取訂單總數與營收（從 platform_fees 計算）
      final totalOrders = fees.length;
      final totalRevenue = fees.fold(0.0, (sum, record) {
        final orderTotal = record.getDoubleValue('order_total') ?? 0.0;
        return sum + orderTotal;
      });

      return PlatformStats(
        suppliersCount: suppliers.length,
        leadersCount: leaders.length,
        consumersCount: consumers.length,
        totalOrders: totalOrders,
        totalRevenue: totalRevenue,
        platformFees: totalFees,
        lastUpdated: DateTime.now(),
      );
    } catch (e) {
      // 如果出錯，返回默認值
      return PlatformStats(
        suppliersCount: 0,
        leadersCount: 0,
        consumersCount: 0,
        totalOrders: 0,
        totalRevenue: 0.0,
        platformFees: 0.0,
        lastUpdated: DateTime.now(),
      );
    }
  }

  /// 獲取收入趨勢（最近30天）
  Future<List<TimeSeriesData>> _getRevenueTrend() async {
    try {
      final thirtyDaysAgo = DateTime.now().subtract(const Duration(days: 30));
      final filter = 'created >= "${thirtyDaysAgo.toIso8601String()}"';

      final fees = await _pbService.getList(
        'platform_fees',
        filter: filter,
        sort: 'created',
      );

      // 按日期分組
      final Map<String, List<RecordModel>> groupedByDate = {};
      for (final fee in fees) {
        final created = fee.getStringValue('created');
        if (created != null) {
          final date = DateTime.parse(created).toLocal();
          final dateKey =
              '${date.year}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}';
          groupedByDate.putIfAbsent(dateKey, () => []).add(fee);
        }
      }

      // 轉換為 TimeSeriesData
      return groupedByDate.entries.map((entry) {
        final date = DateTime.parse('${entry.key}T00:00:00');
        final revenue = entry.value.fold(0.0, (sum, record) {
          final orderTotal = record.getDoubleValue('order_total') ?? 0.0;
          return sum + orderTotal;
        });
        final orders = entry.value.length;

        return TimeSeriesData(
          date: date,
          revenue: revenue,
          orders: orders,
        );
      }).toList()
        ..sort((a, b) => a.date.compareTo(b.date));
    } catch (e) {
      return [];
    }
  }

  /// 獲取用戶增長數據（最近30天）
  Future<List<UserGrowthData>> _getUserGrowth() async {
    try {
      final thirtyDaysAgo = DateTime.now().subtract(const Duration(days: 30));

      // 獲取供應商增長
      final suppliers = await _pbService.getList(
        'suppliers_auth',
        filter: 'created >= "${thirtyDaysAgo.toIso8601String()}"',
        sort: 'created',
      );

      // 獲取團購主增長
      final leaders = await _pbService.getList(
        'leaders_auth',
        filter: 'created >= "${thirtyDaysAgo.toIso8601String()}"',
        sort: 'created',
      );

      // 獲取消費者增長
      final consumers = await _pbService.getList(
        'consumers_auth',
        filter: 'created >= "${thirtyDaysAgo.toIso8601String()}"',
        sort: 'created',
      );

      // 合併所有用戶記錄
      final allUsers = <Map<String, dynamic>>[];

      for (final record in suppliers) {
        final created = record.getStringValue('created');
        if (created != null) {
          allUsers.add({
            'date': DateTime.parse(created).toLocal(),
            'type': 'supplier',
          });
        }
      }

      for (final record in leaders) {
        final created = record.getStringValue('created');
        if (created != null) {
          allUsers.add({
            'date': DateTime.parse(created).toLocal(),
            'type': 'leader',
          });
        }
      }

      for (final record in consumers) {
        final created = record.getStringValue('created');
        if (created != null) {
          allUsers.add({
            'date': DateTime.parse(created).toLocal(),
            'type': 'consumer',
          });
        }
      }

      // 按日期分組
      final Map<String, Map<String, int>> groupedByDate = {};
      for (final user in allUsers) {
        final date = user['date'] as DateTime;
        final type = user['type'] as String;
        final dateKey =
            '${date.year}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}';

        final dateGroup = groupedByDate.putIfAbsent(
            dateKey,
            () => {
                  'supplier': 0,
                  'leader': 0,
                  'consumer': 0,
                });

        dateGroup[type] = (dateGroup[type] ?? 0) + 1;
      }

      // 轉換為 UserGrowthData
      return groupedByDate.entries.map((entry) {
        final date = DateTime.parse('${entry.key}T00:00:00');
        final counts = entry.value;

        return UserGrowthData(
          date: date,
          suppliers: counts['supplier'] ?? 0,
          leaders: counts['leader'] ?? 0,
          consumers: counts['consumer'] ?? 0,
        );
      }).toList()
        ..sort((a, b) => a.date.compareTo(b.date));
    } catch (e) {
      return [];
    }
  }

  /// 重新整理報表數據
  Future<void> refresh() async {
    await loadReports();
  }

  /// 設定日期範圍
  Future<void> setDateRange(DateTime? start, DateTime? end) async {
    state = state.copyWith(
      selectedDateRangeStart: start,
      selectedDateRangeEnd: end,
    );
    await loadReports();
  }
}

/// 報表 Provider
final reportsProvider =
    StateNotifierProvider<ReportsNotifier, ReportsState>((ref) {
  final pbService = ref.watch(pbServiceProvider);
  return ReportsNotifier(pbService);
});

/// 平台統計 Provider（單獨使用）
final platformStatsProvider = FutureProvider<PlatformStats>((ref) async {
  final pbService = ref.watch(pbServiceProvider);
  final notifier = ReportsNotifier(pbService);
  return await notifier._getPlatformStats();
});
