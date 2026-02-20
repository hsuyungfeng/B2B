import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:shared_lib/services/pb_service.dart';
import 'package:admin_panel/core/providers/core_providers.dart';

/// 帳單狀態
class BillingState {
  final List<BillingRecord> records;
  final bool isLoading;
  final String? error;
  final String? searchQuery;
  final BillingStatus? selectedStatus;
  final int currentPage;
  final bool hasMore;

  const BillingState({
    required this.records,
    this.isLoading = false,
    this.error,
    this.searchQuery,
    this.selectedStatus,
    this.currentPage = 1,
    this.hasMore = true,
  });

  /// 是否有帳單記錄
  bool get hasRecords => records.isNotEmpty;

  /// 複製並更新
  BillingState copyWith({
    List<BillingRecord>? records,
    bool? isLoading,
    String? error,
    String? searchQuery,
    BillingStatus? selectedStatus,
    int? currentPage,
    bool? hasMore,
  }) {
    return BillingState(
      records: records ?? this.records,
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
    return 'BillingState(records: ${records.length}, '
        'isLoading: $isLoading, error: $error, '
        'searchQuery: $searchQuery, selectedStatus: $selectedStatus, '
        'currentPage: $currentPage, hasMore: $hasMore)';
  }
}

/// 帳單狀態枚舉
enum BillingStatus {
  pending,
  paid,
  overdue,
}

/// 用戶類型枚舉
enum UserType {
  supplier,
  leader,
}

/// 帳單記錄模型
class BillingRecord {
  final String id;
  final String invoiceNumber;
  final String userName;
  final UserType userType;
  final double amount;
  final double feeRate;
  final String period; // YYYY-MM
  final BillingStatus status;
  final DateTime dueDate;
  final DateTime createdAt;
  final String? relatedOrderId;

  const BillingRecord({
    required this.id,
    required this.invoiceNumber,
    required this.userName,
    required this.userType,
    required this.amount,
    required this.feeRate,
    required this.period,
    required this.status,
    required this.dueDate,
    required this.createdAt,
    this.relatedOrderId,
  });

  factory BillingRecord.fromRecord(RecordModel record) {
    final userTypeString = record.getStringValue('user_type') ?? 'supplier';
    final userType =
        userTypeString == 'supplier' ? UserType.supplier : UserType.leader;

    final statusString = record.getStringValue('status') ?? 'pending';
    BillingStatus status;
    switch (statusString) {
      case 'paid':
        status = BillingStatus.paid;
        break;
      case 'overdue':
        status = BillingStatus.overdue;
        break;
      default:
        status = BillingStatus.pending;
    }

    // 生成發票編號：INV-YYYY-XXX (使用 PocketBase ID 的最後3個字符)
    final invoiceNumber =
        'INV-${DateTime.now().year}-${record.id.substring(record.id.length - 3).toUpperCase()}';

    // 解析日期字段（如果不存在則使用 created）
    final created = DateTime.parse(
        record.getStringValue('created') ?? DateTime.now().toIso8601String());

    // 到期日：created + 30天（或從 due_date 字段獲取）
    final dueDate = record.getStringValue('due_date') != null
        ? DateTime.parse(record.getStringValue('due_date')!)
        : created.add(const Duration(days: 30));

    // 用戶名稱：從 user_id 對應的用戶記錄中獲取（暫時使用 user_id）
    // TODO: 未來可以通過關聯查詢獲取用戶名稱
    final userName =
        '用戶 ${record.getStringValue('user_id')?.substring(0, 6) ?? '未知'}';

    return BillingRecord(
      id: record.id,
      invoiceNumber: invoiceNumber,
      userName: userName,
      userType: userType,
      amount: record.getDoubleValue('fee_amount') ?? 0.0,
      feeRate: record.getDoubleValue('fee_rate') ?? 0.0,
      period: record.getStringValue('billing_month') ??
          DateTime.now().toString().substring(0, 7),
      status: status,
      dueDate: dueDate,
      createdAt: created,
      relatedOrderId: record.getStringValue('related_order_id'),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'invoiceNumber': invoiceNumber,
      'userName': userName,
      'userType': userType.name,
      'amount': amount,
      'feeRate': feeRate,
      'period': period,
      'status': status.name,
      'dueDate': dueDate.toIso8601String(),
      'createdAt': createdAt.toIso8601String(),
      'relatedOrderId': relatedOrderId,
    };
  }
}

/// 帳單 Provider
class BillingNotifier extends StateNotifier<BillingState> {
  final PbService _pbService;

  BillingNotifier(this._pbService) : super(const BillingState(records: []));

  /// 載入帳單記錄
  Future<void> loadRecords({bool refresh = false}) async {
    try {
      state = state.copyWith(isLoading: true, error: null);

      // 構建過濾條件
      String filter = '';
      final conditions = <String>[];

      if (state.searchQuery?.isNotEmpty == true) {
        final query = state.searchQuery!.trim();
        // 搜尋 user_id 或 related_order_id
        conditions
            .add("(user_id ~ '%$query%' || related_order_id ~ '%$query%')");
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
        'platform_fees',
        filter: filter.isNotEmpty ? filter : null,
        sort: '-created',
        page: state.currentPage,
      );

      final billingRecords = records.map(BillingRecord.fromRecord).toList();

      state = state.copyWith(
        records:
            refresh ? billingRecords : [...state.records, ...billingRecords],
        isLoading: false,
        hasMore: records.isNotEmpty, // 如果還有資料，hasMore 為 true
      );
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: '載入帳單記錄失敗: $e',
      );
    }
  }

  /// 搜尋帳單記錄
  Future<void> searchRecords(String query) async {
    state = state.copyWith(searchQuery: query, currentPage: 1);
    await loadRecords(refresh: true);
  }

  /// 篩選狀態
  Future<void> filterByStatus(BillingStatus? status) async {
    state = state.copyWith(selectedStatus: status, currentPage: 1);
    await loadRecords(refresh: true);
  }

  /// 載入更多
  Future<void> loadMore() async {
    if (state.isLoading || !state.hasMore) return;

    state = state.copyWith(currentPage: state.currentPage + 1);
    await loadRecords(refresh: false);
  }

  /// 更新帳單狀態
  Future<void> updateRecordStatus(
      String recordId, BillingStatus newStatus) async {
    try {
      await _pbService.update('platform_fees', recordId, {
        'status': newStatus.name,
      });

      // 更新本地狀態
      final updatedRecords = state.records.map((record) {
        if (record.id == recordId) {
          return BillingRecord(
            id: record.id,
            invoiceNumber: record.invoiceNumber,
            userName: record.userName,
            userType: record.userType,
            amount: record.amount,
            feeRate: record.feeRate,
            period: record.period,
            status: newStatus,
            dueDate: record.dueDate,
            createdAt: record.createdAt,
            relatedOrderId: record.relatedOrderId,
          );
        }
        return record;
      }).toList();

      state = state.copyWith(records: updatedRecords);
    } catch (e) {
      state = state.copyWith(error: '更新帳單狀態失敗: $e');
    }
  }

  /// 獲取統計數據（用於卡片顯示）
  Future<Map<String, dynamic>> getStatistics() async {
    try {
      // 獲取所有記錄進行統計
      final records = await _pbService.getList(
        'platform_fees',
        filter: null,
        sort: '-created',
        page: 1,
      );

      double pendingAmount = 0.0;
      double paidAmount = 0.0;
      double overdueAmount = 0.0;

      for (final record in records) {
        final amount = record.getDoubleValue('fee_amount') ?? 0.0;
        final status = record.getStringValue('status') ?? 'pending';

        switch (status) {
          case 'pending':
            pendingAmount += amount;
            break;
          case 'paid':
            paidAmount += amount;
            break;
          case 'overdue':
            overdueAmount += amount;
            break;
        }
      }

      return {
        'pending': pendingAmount,
        'paid': paidAmount,
        'overdue': overdueAmount,
        'total': pendingAmount + paidAmount + overdueAmount,
      };
    } catch (e) {
      return {
        'pending': 0.0,
        'paid': 0.0,
        'overdue': 0.0,
        'total': 0.0,
      };
    }
  }
}

/// 帳單 Provider
final billingProvider =
    StateNotifierProvider<BillingNotifier, BillingState>((ref) {
  final pbService = ref.watch(pbServiceProvider);
  return BillingNotifier(pbService);
});
