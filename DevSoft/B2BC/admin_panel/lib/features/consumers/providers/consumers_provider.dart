import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:shared_lib/services/pb_service.dart';
import 'package:admin_panel/core/providers/core_providers.dart';

/// 消費者狀態
class ConsumersState {
  final List<Consumer> consumers;
  final bool isLoading;
  final String? error;
  final String? searchQuery;
  final ConsumerStatus? selectedStatus;
  final int currentPage;
  final bool hasMore;

  const ConsumersState({
    required this.consumers,
    this.isLoading = false,
    this.error,
    this.searchQuery,
    this.selectedStatus,
    this.currentPage = 1,
    this.hasMore = true,
  });

  /// 是否有消費者
  bool get hasConsumers => consumers.isNotEmpty;

  /// 複製並更新
  ConsumersState copyWith({
    List<Consumer>? consumers,
    bool? isLoading,
    String? error,
    String? searchQuery,
    ConsumerStatus? selectedStatus,
    int? currentPage,
    bool? hasMore,
  }) {
    return ConsumersState(
      consumers: consumers ?? this.consumers,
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
    return 'ConsumersState(consumers: ${consumers.length}, '
        'isLoading: $isLoading, error: $error, '
        'searchQuery: $searchQuery, selectedStatus: $selectedStatus, '
        'currentPage: $currentPage, hasMore: $hasMore)';
  }
}

/// 消費者狀態枚舉
enum ConsumerStatus {
  active,
  inactive,
}

/// 消費者模型
class Consumer {
  final String id;
  final String name;
  final String phone;
  final String email;
  final String address;
  final ConsumerStatus status;
  final DateTime createdAt;
  final int totalOrders;
  final double totalSpent;

  const Consumer({
    required this.id,
    required this.name,
    required this.phone,
    required this.email,
    required this.address,
    required this.status,
    required this.createdAt,
    required this.totalOrders,
    required this.totalSpent,
  });

  factory Consumer.fromRecord(RecordModel record) {
    // 從 consumers_auth collection 解析
    final statusString = record.getStringValue('status') ?? 'active';
    ConsumerStatus status;
    switch (statusString) {
      case 'inactive':
        status = ConsumerStatus.inactive;
        break;
      default:
        status = ConsumerStatus.active;
    }

    return Consumer(
      id: record.id,
      name: record.getStringValue('name') ??
          record.getStringValue('username') ??
          '未命名',
      phone: record.getStringValue('phone') ?? '',
      email: record.getStringValue('email') ?? '',
      address: record.getStringValue('address') ?? '未指定地址',
      status: status,
      createdAt: DateTime.parse(
          record.getStringValue('created') ?? DateTime.now().toIso8601String()),
      totalOrders: record.getIntValue('total_orders') ?? 0,
      totalSpent: record.getDoubleValue('total_spent') ?? 0.0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'phone': phone,
      'email': email,
      'address': address,
      'status': status.name,
      'createdAt': createdAt.toIso8601String(),
      'totalOrders': totalOrders,
      'totalSpent': totalSpent,
    };
  }
}

/// 消費者 Provider
class ConsumersNotifier extends StateNotifier<ConsumersState> {
  final PbService _pbService;

  ConsumersNotifier(this._pbService)
      : super(const ConsumersState(consumers: []));

  /// 載入消費者列表
  Future<void> loadConsumers({bool refresh = false}) async {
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
        'consumers_auth',
        filter: filter.isNotEmpty ? filter : null,
        sort: '-created',
        page: state.currentPage,
      );

      final consumers = records.map(Consumer.fromRecord).toList();

      state = state.copyWith(
        consumers: refresh ? consumers : [...state.consumers, ...consumers],
        isLoading: false,
        hasMore: records.isNotEmpty, // 如果還有資料，hasMore 為 true
      );
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: '載入消費者失敗: $e',
      );
    }
  }

  /// 搜尋消費者
  Future<void> searchConsumers(String query) async {
    state = state.copyWith(searchQuery: query, currentPage: 1);
    await loadConsumers(refresh: true);
  }

  /// 篩選狀態
  Future<void> filterByStatus(ConsumerStatus? status) async {
    state = state.copyWith(selectedStatus: status, currentPage: 1);
    await loadConsumers(refresh: true);
  }

  /// 載入更多
  Future<void> loadMore() async {
    if (state.isLoading || !state.hasMore) return;

    state = state.copyWith(currentPage: state.currentPage + 1);
    await loadConsumers(refresh: false);
  }

  /// 更新消費者狀態
  Future<void> updateConsumerStatus(
      String consumerId, ConsumerStatus newStatus) async {
    try {
      await _pbService.update('consumers_auth', consumerId, {
        'status': newStatus.name,
      });

      // 更新本地狀態
      final updatedConsumers = state.consumers.map((consumer) {
        if (consumer.id == consumerId) {
          return Consumer(
            id: consumer.id,
            name: consumer.name,
            phone: consumer.phone,
            email: consumer.email,
            address: consumer.address,
            status: newStatus,
            createdAt: consumer.createdAt,
            totalOrders: consumer.totalOrders,
            totalSpent: consumer.totalSpent,
          );
        }
        return consumer;
      }).toList();

      state = state.copyWith(consumers: updatedConsumers);
    } catch (e) {
      state = state.copyWith(error: '更新消費者狀態失敗: $e');
    }
  }
}

/// 消費者 Provider
final consumersProvider =
    StateNotifierProvider<ConsumersNotifier, ConsumersState>((ref) {
  final pbService = ref.watch(pbServiceProvider);
  return ConsumersNotifier(pbService);
});
