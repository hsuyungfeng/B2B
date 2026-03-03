import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'api_client.dart';
import '../models/b2c_product.dart';

/// 增強版 B2C 服務，包含錯誤處理
class B2CServiceEnhanced {
  final ApiClient _apiClient;

  B2CServiceEnhanced(this._apiClient);

  /// 搜尋附近商品 (5km 範圍) - 安全版本
  Future<B2CProductSearchResponse> searchNearbyProductsSafe({
    required double latitude,
    required double longitude,
    double radiusKm = 5.0,
    String? category,
    String? keyword,
    String? sortBy,
    bool ascending = true,
    int page = 1,
    int limit = 20,
  }) async {
    try {
      final response = await _apiClient.get(
        '/b2c/products/nearby',
        queryParameters: {
          'latitude': latitude,
          'longitude': longitude,
          'radius': radiusKm,
          if (category != null) 'category': category,
          if (keyword != null) 'keyword': keyword,
          if (sortBy != null) 'sortBy': sortBy,
          'ascending': ascending,
          'page': page,
          'limit': limit,
        },
      );

      return B2CProductSearchResponse.fromJson(response.data);
    } catch (e) {
      // 這裡會由錯誤處理器處理
      rethrow;
    }
  }

  /// 取得商品詳情 - 安全版本
  Future<B2CProduct> getProductSafe(String productId) async {
    try {
      final response = await _apiClient.get('/b2c/products/$productId');
      return B2CProduct.fromJson(response.data);
    } catch (e) {
      rethrow;
    }
  }

  /// 取得附近團購主 - 安全版本
  Future<List<NearbyLeaderResponse>> getNearbyLeadersSafe({
    required double latitude,
    required double longitude,
    double radiusKm = 5.0,
  }) async {
    try {
      final response = await _apiClient.get(
        '/users/leaders/nearby',
        queryParameters: {
          'latitude': latitude,
          'longitude': longitude,
          'radiusKm': radiusKm,
        },
      );

      return (response.data as List)
          .map((item) => NearbyLeaderResponse.fromJson(item))
          .toList();
    } catch (e) {
      rethrow;
    }
  }

  /// 搜尋團購主 (名稱或地區) - 安全版本
  Future<List<NearbyLeaderResponse>> searchLeadersSafe({
    String? name,
    String? area,
    int page = 1,
    int limit = 20,
  }) async {
    try {
      final response = await _apiClient.get(
        '/users/leaders/search',
        queryParameters: {
          if (name != null) 'name': name,
          if (area != null) 'area': area,
          'page': page,
          'limit': limit,
        },
      );

      return (response.data as List)
          .map((item) => NearbyLeaderResponse.fromJson(item))
          .toList();
    } catch (e) {
      rethrow;
    }
  }

  /// 取得取貨點 - 安全版本
  Future<List<PickupPoint>> getPickupPointsSafe({
    String? leaderId,
    double? latitude,
    double? longitude,
    double? radiusKm,
  }) async {
    try {
      final response = await _apiClient.get(
        '/b2c/pickup-points',
        queryParameters: {
          if (leaderId != null) 'leaderId': leaderId,
          if (latitude != null) 'latitude': latitude,
          if (longitude != null) 'longitude': longitude,
          if (radiusKm != null) 'radiusKm': radiusKm,
        },
      );

      return (response.data as List)
          .map((item) => PickupPoint.fromJson(item))
          .toList();
    } catch (e) {
      rethrow;
    }
  }

  /// 取得附近取貨點 - 安全版本
  Future<List<PickupPoint>> getNearbyPickupPointsSafe({
    required double latitude,
    required double longitude,
    double radiusKm = 5.0,
  }) async {
    try {
      final response = await _apiClient.get(
        '/b2c/pickup-points/nearby',
        queryParameters: {
          'latitude': latitude,
          'longitude': longitude,
          'radiusKm': radiusKm,
        },
      );

      return (response.data as List)
          .map((item) => PickupPoint.fromJson(item))
          .toList();
    } catch (e) {
      rethrow;
    }
  }

  /// 建立訂單 - 安全版本
  Future<B2COrder> createOrderSafe({
    required String productId,
    required int quantity,
    String? pickupPointId,
    String? notes,
  }) async {
    try {
      final response = await _apiClient.post(
        '/b2c/orders',
        data: {
          'productId': productId,
          'quantity': quantity,
          if (pickupPointId != null) 'pickupPointId': pickupPointId,
          if (notes != null) 'notes': notes,
        },
      );

      return B2COrder.fromJson(response.data);
    } catch (e) {
      rethrow;
    }
  }

  /// 取得我的訂單 - 安全版本
  Future<List<B2COrder>> getMyOrdersSafe({
    String? status,
    int page = 1,
    int limit = 20,
  }) async {
    try {
      final response = await _apiClient.get(
        '/b2c/orders/my-orders',
        queryParameters: {
          if (status != null) 'status': status,
          'page': page,
          'limit': limit,
        },
      );

      return (response.data as List)
          .map((item) => B2COrder.fromJson(item))
          .toList();
    } catch (e) {
      rethrow;
    }
  }

  /// 取消訂單 - 安全版本
  Future<void> cancelOrderSafe(String orderId) async {
    try {
      await _apiClient.put('/b2c/orders/$orderId/cancel');
    } catch (e) {
      rethrow;
    }
  }

  /// 取得消費者統計 - 安全版本
  Future<ConsumerStats> getConsumerStatsSafe() async {
    try {
      final response = await _apiClient.get('/b2c/orders/consumer-stats');
      return ConsumerStats.fromJson(response.data);
    } catch (e) {
      rethrow;
    }
  }
}

/// 消費者統計模型
class ConsumerStats {
  final int totalOrders;
  final int pendingOrders;
  final int completedOrders;
  final double totalSpent;
  final int favoriteLeadersCount;

  ConsumerStats({
    required this.totalOrders,
    required this.pendingOrders,
    required this.completedOrders,
    required this.totalSpent,
    required this.favoriteLeadersCount,
  });

  factory ConsumerStats.fromJson(Map<String, dynamic> json) {
    return ConsumerStats(
      totalOrders: json['totalOrders'] ?? 0,
      pendingOrders: json['pendingOrders'] ?? 0,
      completedOrders: json['completedOrders'] ?? 0,
      totalSpent: (json['totalSpent'] as num?)?.toDouble() ?? 0.0,
      favoriteLeadersCount: json['favoriteLeadersCount'] ?? 0,
    );
  }
}

/// Provider
final b2cServiceEnhancedProvider = Provider<B2CServiceEnhanced>((ref) {
  final apiClient = ref.watch(apiClientProvider);
  return B2CServiceEnhanced(apiClient);
});

/// 取貨點模型
class PickupPoint {
  final String id;
  final String leaderId;
  final String name;
  final String address;
  final double latitude;
  final double longitude;
  final String? contactPhone;
  final String? businessHours;
  final DateTime createdAt;

  PickupPoint({
    required this.id,
    required this.leaderId,
    required this.name,
    required this.address,
    required this.latitude,
    required this.longitude,
    this.contactPhone,
    this.businessHours,
    required this.createdAt,
  });

  factory PickupPoint.fromJson(Map<String, dynamic> json) {
    return PickupPoint(
      id: json['id'],
      leaderId: json['leaderId'],
      name: json['name'],
      address: json['address'],
      latitude: (json['latitude'] as num).toDouble(),
      longitude: (json['longitude'] as num).toDouble(),
      contactPhone: json['contactPhone'],
      businessHours: json['businessHours'],
      createdAt: DateTime.parse(json['createdAt']),
    );
  }
}

/// B2C 訂單模型
class B2COrder {
  final String id;
  final String productId;
  final String consumerId;
  final String leaderId;
  final String? pickupPointId;
  final int quantity;
  final double tierPrice;
  final double totalAmount;
  final String status;
  final String paymentStatus;
  final DateTime createdAt;
  final DateTime updatedAt;

  // 關聯資料
  final B2CProduct? product;
  final PickupPoint? pickupPoint;

  B2COrder({
    required this.id,
    required this.productId,
    required this.consumerId,
    required this.leaderId,
    this.pickupPointId,
    required this.quantity,
    required this.tierPrice,
    required this.totalAmount,
    required this.status,
    required this.paymentStatus,
    required this.createdAt,
    required this.updatedAt,
    this.product,
    this.pickupPoint,
  });

  factory B2COrder.fromJson(Map<String, dynamic> json) {
    return B2COrder(
      id: json['id'],
      productId: json['productId'],
      consumerId: json['consumerId'],
      leaderId: json['leaderId'],
      pickupPointId: json['pickupPointId'],
      quantity: json['quantity'],
      tierPrice: (json['tierPrice'] as num).toDouble(),
      totalAmount: (json['totalAmount'] as num).toDouble(),
      status: json['status'],
      paymentStatus: json['paymentStatus'],
      createdAt: DateTime.parse(json['createdAt']),
      updatedAt: DateTime.parse(json['updatedAt']),
      product:
          json['product'] != null ? B2CProduct.fromJson(json['product']) : null,
      pickupPoint: json['pickupPoint'] != null
          ? PickupPoint.fromJson(json['pickupPoint'])
          : null,
    );
  }

  // 檢查訂單是否可取消
  bool get canCancel => status == 'pending' || status == 'confirmed';

  // 取得訂單狀態顯示文字
  String get statusDisplay {
    switch (status) {
      case 'pending':
        return '待確認';
      case 'confirmed':
        return '已確認';
      case 'processing':
        return '處理中';
      case 'ready_for_pickup':
        return '待取貨';
      case 'completed':
        return '已完成';
      case 'cancelled':
        return '已取消';
      default:
        return status;
    }
  }

  // 取得付款狀態顯示文字
  String get paymentStatusDisplay {
    switch (paymentStatus) {
      case 'pending':
        return '待付款';
      case 'paid':
        return '已付款';
      case 'refunded':
        return '已退款';
      case 'failed':
        return '付款失敗';
      default:
        return paymentStatus;
    }
  }
}
