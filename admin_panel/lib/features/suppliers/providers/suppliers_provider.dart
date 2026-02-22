import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:shared_lib/services/pb_service.dart';
import 'package:admin_panel/core/providers/core_providers.dart';

/// 供應商狀態
class SuppliersState {
  final List<Supplier> suppliers;
  final bool isLoading;
  final String? error;
  final String? searchQuery;
  final SupplierStatus? selectedStatus;
  final int currentPage;
  final bool hasMore;

  const SuppliersState({
    required this.suppliers,
    this.isLoading = false,
    this.error,
    this.searchQuery,
    this.selectedStatus,
    this.currentPage = 1,
    this.hasMore = true,
  });

  /// 是否有供應商
  bool get hasSuppliers => suppliers.isNotEmpty;

  /// 複製並更新
  SuppliersState copyWith({
    List<Supplier>? suppliers,
    bool? isLoading,
    String? error,
    String? searchQuery,
    SupplierStatus? selectedStatus,
    int? currentPage,
    bool? hasMore,
  }) {
    return SuppliersState(
      suppliers: suppliers ?? this.suppliers,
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
    return 'SuppliersState(suppliers: ${suppliers.length}, '
        'isLoading: $isLoading, error: $error, '
        'searchQuery: $searchQuery, selectedStatus: $selectedStatus, '
        'currentPage: $currentPage, hasMore: $hasMore)';
  }
}

/// 供應商狀態枚舉
enum SupplierStatus {
  active,
  inactive,
  pending,
}

/// 供應商模型
class Supplier {
  final String id;
  final String name;
  final String contactPerson;
  final String phone;
  final String email;
  final SupplierStatus status;
  final DateTime createdAt;

  const Supplier({
    required this.id,
    required this.name,
    required this.contactPerson,
    required this.phone,
    required this.email,
    required this.status,
    required this.createdAt,
  });

  factory Supplier.fromRecord(RecordModel record) {
    final statusString = record.getStringValue('status') ?? 'pending';
    SupplierStatus status;
    switch (statusString) {
      case 'active':
        status = SupplierStatus.active;
        break;
      case 'inactive':
        status = SupplierStatus.inactive;
        break;
      default:
        status = SupplierStatus.pending;
    }

    return Supplier(
      id: record.id,
      name: record.getStringValue('company_name') ??
          record.getStringValue('name') ??
          '未命名供應商',
      contactPerson: record.getStringValue('contact_person') ??
          record.getStringValue('username') ??
          '未指定聯絡人',
      phone: record.getStringValue('phone') ?? '',
      email: record.getStringValue('email') ?? '',
      status: status,
      createdAt: DateTime.parse(
          record.getStringValue('created') ?? DateTime.now().toIso8601String()),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'contactPerson': contactPerson,
      'phone': phone,
      'email': email,
      'status': status.name,
      'createdAt': createdAt.toIso8601String(),
    };
  }
}

/// 供應商 Provider
class SuppliersNotifier extends StateNotifier<SuppliersState> {
  final PbService _pbService;

  SuppliersNotifier(this._pbService)
      : super(const SuppliersState(suppliers: []));

  /// 載入供應商列表
  Future<void> loadSuppliers({bool refresh = false}) async {
    try {
      state = state.copyWith(isLoading: true, error: null);

      // 構建過濾條件
      String filter = '';
      final conditions = <String>[];

      if (state.searchQuery?.isNotEmpty == true) {
        final query = state.searchQuery!.trim();
        conditions.add(
            "(company_name ~ '%$query%' || contact_person ~ '%$query%' || phone ~ '%$query%' || email ~ '%$query%')");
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
        'suppliers_auth',
        filter: filter.isNotEmpty ? filter : null,
        sort: '-created',
        page: state.currentPage,
      );

      final suppliers = records.map(Supplier.fromRecord).toList();

      state = state.copyWith(
        suppliers: refresh ? suppliers : [...state.suppliers, ...suppliers],
        isLoading: false,
        hasMore: records.isNotEmpty, // 如果還有資料，hasMore 為 true
      );
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: '載入供應商失敗: $e',
      );
    }
  }

  /// 搜尋供應商
  Future<void> searchSuppliers(String query) async {
    state = state.copyWith(searchQuery: query, currentPage: 1);
    await loadSuppliers(refresh: true);
  }

  /// 篩選狀態
  Future<void> filterByStatus(SupplierStatus? status) async {
    state = state.copyWith(selectedStatus: status, currentPage: 1);
    await loadSuppliers(refresh: true);
  }

  /// 載入更多
  Future<void> loadMore() async {
    if (state.isLoading || !state.hasMore) return;

    state = state.copyWith(currentPage: state.currentPage + 1);
    await loadSuppliers(refresh: false);
  }

  /// 更新供應商狀態
  Future<void> updateSupplierStatus(
      String supplierId, SupplierStatus newStatus) async {
    try {
      await _pbService.update('suppliers_auth', supplierId, {
        'status': newStatus.name,
      });

      // 更新本地狀態
      final updatedSuppliers = state.suppliers.map((supplier) {
        if (supplier.id == supplierId) {
          return Supplier(
            id: supplier.id,
            name: supplier.name,
            contactPerson: supplier.contactPerson,
            phone: supplier.phone,
            email: supplier.email,
            status: newStatus,
            createdAt: supplier.createdAt,
          );
        }
        return supplier;
      }).toList();

      state = state.copyWith(suppliers: updatedSuppliers);
    } catch (e) {
      state = state.copyWith(error: '更新供應商狀態失敗: $e');
    }
  }
}

/// 供應商 Provider
final suppliersProvider =
    StateNotifierProvider<SuppliersNotifier, SuppliersState>((ref) {
  final pbService = ref.watch(pbServiceProvider);
  return SuppliersNotifier(pbService);
});
