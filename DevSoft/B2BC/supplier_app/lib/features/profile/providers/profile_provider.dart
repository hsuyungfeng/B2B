import 'dart:convert';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:shared_lib/shared_lib.dart';
import '../../../../core/providers/core_providers.dart';

/// 供應商個人資料模型
class SupplierProfile {
  final String id;
  final DateTime created;
  final DateTime updated;
  final String email;
  final String name;
  final String? phone;
  final String? companyName;
  final String? taxId;
  final String? address;
  final String? contactPerson;
  final String? businessType;
  final String? avatarUrl;
  final Map<String, dynamic>? settings;

  SupplierProfile({
    required this.id,
    required this.created,
    required this.updated,
    required this.email,
    required this.name,
    this.phone,
    this.companyName,
    this.taxId,
    this.address,
    this.contactPerson,
    this.businessType,
    this.avatarUrl,
    this.settings,
  });

  factory SupplierProfile.fromRecord(RecordModel record) {
    return SupplierProfile(
      id: record.id,
      created: DateTime.parse(record.getStringValue('created') ?? ''),
      updated: DateTime.parse(record.getStringValue('updated') ?? ''),
      email: record.getStringValue('email') ?? '',
      name: record.getStringValue('name') ?? '',
      phone: record.getStringValue('phone'),
      companyName: record.getStringValue('company_name'),
      taxId: record.getStringValue('tax_id'),
      address: record.getStringValue('address'),
      contactPerson: record.getStringValue('contact_person'),
      businessType: record.getStringValue('business_type'),
      avatarUrl: record.getStringValue('avatar').isEmpty
          ? null
          : record.getStringValue('avatar'),
      settings: _parseSettings(record.getStringValue('settings')),
    );
  }

  static Map<String, dynamic>? _parseSettings(String? settingsJson) {
    if (settingsJson == null || settingsJson.isEmpty) {
      return null;
    }
    try {
      return jsonDecode(settingsJson) as Map<String, dynamic>;
    } catch (e) {
      print('Failed to parse settings JSON: $e');
      return null;
    }
  }

  Map<String, dynamic> toJson() {
    return {
      'name': name,
      'phone': phone,
      'company_name': companyName,
      'tax_id': taxId,
      'address': address,
      'contact_person': contactPerson,
      'business_type': businessType,
      'avatar': avatarUrl,
      'settings': settings != null ? jsonEncode(settings) : null,
    };
  }
}

/// 供應商個人資料 Provider
final supplierProfileProvider =
    FutureProvider.autoDispose<SupplierProfile?>((ref) async {
  final pbService = ref.watch(pbServiceProvider);
  final authService = ref.watch(authServiceProvider);

  final currentUser = authService.currentUser;
  if (currentUser == null) return null;

  try {
    // 從 suppliers_auth collection 取得完整個人資料
    final record = await pbService.getOne('suppliers_auth', currentUser.id);
    return SupplierProfile.fromRecord(record);
  } catch (e) {
    print('Error fetching supplier profile: $e');
    return null;
  }
});

/// 更新供應商個人資料的 Provider
class ProfileUpdateNotifier extends StateNotifier<AsyncValue<void>> {
  final Ref ref;

  ProfileUpdateNotifier(this.ref) : super(const AsyncValue.data(null));

  Future<void> updateProfile(SupplierProfile profile) async {
    state = const AsyncValue.loading();
    try {
      final pbService = ref.read(pbServiceProvider);
      final authService = ref.read(authServiceProvider);

      final currentUser = authService.currentUser;
      if (currentUser == null) {
        throw Exception('未登入');
      }

      await pbService.update(
          'suppliers_auth', currentUser.id, profile.toJson());

      // 刷新個人資料
      ref.invalidate(supplierProfileProvider);

      state = const AsyncValue.data(null);
    } catch (e) {
      state = AsyncValue.error(e, StackTrace.current);
      rethrow;
    }
  }
}

final profileUpdateProvider =
    StateNotifierProvider<ProfileUpdateNotifier, AsyncValue<void>>(
        (ref) => ProfileUpdateNotifier(ref));

/// 供應商統計數據
class SupplierStats {
  final int totalProducts;
  final int activeProducts;
  final int totalOrders;
  final int activeOrders;
  final double totalRevenue;
  final double pendingFees;

  SupplierStats({
    required this.totalProducts,
    required this.activeProducts,
    required this.totalOrders,
    required this.activeOrders,
    required this.totalRevenue,
    required this.pendingFees,
  });
}

/// 供應商統計數據 Provider
final supplierStatsProvider = FutureProvider<SupplierStats>((ref) async {
  final pbService = ref.watch(pbServiceProvider);
  final authService = ref.watch(authServiceProvider);

  final currentUser = authService.currentUser;
  if (currentUser == null) {
    return SupplierStats(
      totalProducts: 0,
      activeProducts: 0,
      totalOrders: 0,
      activeOrders: 0,
      totalRevenue: 0,
      pendingFees: 0,
    );
  }

  final supplierId = currentUser.id;

  try {
    // 取得商品統計
    final productsFilter = 'supplier_id = "$supplierId"';
    final products =
        await pbService.getList('b2b_products', filter: productsFilter);
    final activeProducts =
        products.where((p) => p.getStringValue('status') == 'active').length;

    // 取得訂單統計
    final ordersFilter = 'product.supplier_id = "$supplierId"';
    final orders = await pbService.getList('b2b_orders', filter: ordersFilter);
    final activeOrders =
        orders.where((o) => o.getStringValue('status') == 'active').length;

    // 計算總營收（從 platform_fees）
    final feesFilter = 'user_type = "supplier" && user_id = "$supplierId"';
    final fees = await pbService.getList('platform_fees', filter: feesFilter);
    final totalRevenue = fees.fold(
        0.0, (sum, fee) => sum + (fee.getDoubleValue('order_total') ?? 0));
    final pendingFees = fees
        .where((fee) => fee.getStringValue('status') == 'pending')
        .fold(0.0, (sum, fee) => sum + (fee.getDoubleValue('fee_amount') ?? 0));

    return SupplierStats(
      totalProducts: products.length,
      activeProducts: activeProducts,
      totalOrders: orders.length,
      activeOrders: activeOrders,
      totalRevenue: totalRevenue,
      pendingFees: pendingFees,
    );
  } catch (e) {
    print('Error fetching supplier stats: $e');
    return SupplierStats(
      totalProducts: 0,
      activeProducts: 0,
      totalOrders: 0,
      activeOrders: 0,
      totalRevenue: 0,
      pendingFees: 0,
    );
  }
});
