import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:shared_lib/services/pb_service.dart';
import 'package:admin_panel/core/providers/core_providers.dart';

/// 團購主狀態
class LeadersState {
  final List<Leader> leaders;
  final bool isLoading;
  final String? error;
  final String? searchQuery;
  final LeaderStatus? selectedStatus;
  final int currentPage;
  final bool hasMore;

  const LeadersState({
    required this.leaders,
    this.isLoading = false,
    this.error,
    this.searchQuery,
    this.selectedStatus,
    this.currentPage = 1,
    this.hasMore = true,
  });

  /// 是否有團購主
  bool get hasLeaders => leaders.isNotEmpty;

  /// 複製並更新
  LeadersState copyWith({
    List<Leader>? leaders,
    bool? isLoading,
    String? error,
    String? searchQuery,
    LeaderStatus? selectedStatus,
    int? currentPage,
    bool? hasMore,
  }) {
    return LeadersState(
      leaders: leaders ?? this.leaders,
      isLoading: isLoading ?? this.isLoading,
      error: error ?? this.error,
      searchQuery: searchQuery ?? this.searchQuery,
      selectedStatus: selectedStatus ?? this.selectedStatus,
      currentPage: currentPage ?? this.currentPage,
      hasMore: hasMore ?? this.hasMore,
    );
  }

  @override
  String toString() {
    return 'LeadersState(leaders: ${leaders.length}, '
        'isLoading: $isLoading, error: $error, '
        'searchQuery: $searchQuery, selectedStatus: $selectedStatus, '
        'currentPage: $currentPage, hasMore: $hasMore)';
  }
}

/// 團購主狀態枚舉
enum LeaderStatus {
  active,
  inactive,
  pending,
}

/// 團購主模型
class Leader {
  final String id;
  final String name;
  final String phone;
  final String email;
  final String area;
  final LeaderStatus status;
  final DateTime createdAt;
  final int totalOrders;
  final double totalRevenue;

  const Leader({
    required this.id,
    required this.name,
    required this.phone,
    required this.email,
    required this.area,
    required this.status,
    required this.createdAt,
    required this.totalOrders,
    required this.totalRevenue,
  });

  factory Leader.fromRecord(RecordModel record) {
    // 從 leaders_auth collection 解析
    final statusString = record.getStringValue('status') ?? 'pending';
    LeaderStatus status;
    switch (statusString) {
      case 'active':
        status = LeaderStatus.active;
        break;
      case 'inactive':
        status = LeaderStatus.inactive;
        break;
      default:
        status = LeaderStatus.pending;
    }

    return Leader(
      id: record.id,
      name: record.getStringValue('name') ??
          record.getStringValue('username') ??
          '未命名',
      phone: record.getStringValue('phone') ?? '',
      email: record.getStringValue('email') ?? '',
      area: record.getStringValue('area') ?? '未指定區域',
      status: status,
      createdAt: DateTime.parse(
          record.getStringValue('created') ?? DateTime.now().toIso8601String()),
      totalOrders: record.getIntValue('total_orders') ?? 0,
      totalRevenue: record.getDoubleValue('total_revenue') ?? 0.0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'phone': phone,
      'email': email,
      'area': area,
      'status': status.name,
      'createdAt': createdAt.toIso8601String(),
      'totalOrders': totalOrders,
      'totalRevenue': totalRevenue,
    };
  }
}

/// 團購主 Provider
class LeadersNotifier extends StateNotifier<LeadersState> {
  final PbService _pbService;

  LeadersNotifier(this._pbService) : super(const LeadersState(leaders: []));

  /// 載入團購主列表
  Future<void> loadLeaders({bool refresh = false}) async {
    try {
      state = state.copyWith(isLoading: true, error: null);

      // 構建過濾條件
      String filter = '';
      final conditions = <String>[];

      if (state.searchQuery?.isNotEmpty == true) {
        final query = state.searchQuery!.trim();
        conditions.add(
            "(name ~ '%$query%' || email ~ '%$query%' || phone ~ '%$query%')");
      }

      if (state.selectedStatus != null) {
        final status = state.selectedStatus!.name;
        conditions.add("status = '$status'");
      }

      if (conditions.isNotEmpty) {
        filter = conditions.join(' && ');
      }

      // 從 PocketBase 獲取資料
      final records = await _pbService.getList(
        'leaders_auth',
        filter: filter.isNotEmpty ? filter : null,
        sort: '-created',
        page: state.currentPage,
      );

      final leaders = records.map(Leader.fromRecord).toList();

      state = state.copyWith(
        leaders: refresh ? leaders : [...state.leaders, ...leaders],
        isLoading: false,
        hasMore: records.isNotEmpty, // 如果還有資料，hasMore 為 true
      );
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: '載入團購主失敗: $e',
      );
    }
  }

  /// 搜尋團購主
  Future<void> searchLeaders(String query) async {
    state = state.copyWith(searchQuery: query, currentPage: 1);
    await loadLeaders(refresh: true);
  }

  /// 篩選狀態
  Future<void> filterByStatus(LeaderStatus? status) async {
    state = state.copyWith(selectedStatus: status, currentPage: 1);
    await loadLeaders(refresh: true);
  }

  /// 載入更多
  Future<void> loadMore() async {
    if (state.isLoading || !state.hasMore) return;

    state = state.copyWith(currentPage: state.currentPage + 1);
    await loadLeaders(refresh: false);
  }

  /// 更新團購主狀態
  Future<void> updateLeaderStatus(
      String leaderId, LeaderStatus newStatus) async {
    try {
      await _pbService.update('leaders_auth', leaderId, {
        'status': newStatus.name,
      });

      // 更新本地狀態
      final updatedLeaders = state.leaders.map((leader) {
        if (leader.id == leaderId) {
          return Leader(
            id: leader.id,
            name: leader.name,
            phone: leader.phone,
            email: leader.email,
            area: leader.area,
            status: newStatus,
            createdAt: leader.createdAt,
            totalOrders: leader.totalOrders,
            totalRevenue: leader.totalRevenue,
          );
        }
        return leader;
      }).toList();

      state = state.copyWith(leaders: updatedLeaders);
    } catch (e) {
      state = state.copyWith(error: '更新團購主狀態失敗: $e');
    }
  }
}

/// 團購主 Provider
final leadersProvider =
    StateNotifierProvider<LeadersNotifier, LeadersState>((ref) {
  final pbService = ref.watch(pbServiceProvider);
  return LeadersNotifier(pbService);
});
