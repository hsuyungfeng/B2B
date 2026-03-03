import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'api_client.dart';
import '../models/b2c_product.dart';

// B2C 服務
class B2CService {
  final ApiClient _apiClient;

  B2CService(this._apiClient);

  // 搜尋附近商品 (5km 範圍)
  Future<B2CProductSearchResponse> searchNearbyProducts({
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
    final response = await _apiClient.get(
      '/b2c/products',
      queryParameters: B2CProductSearchRequest(
        latitude: latitude,
        longitude: longitude,
        radiusKm: radiusKm,
        category: category,
        keyword: keyword,
        sortBy: sortBy,
        ascending: ascending,
        page: page,
        limit: limit,
      ).toJson(),
    );

    return B2CProductSearchResponse.fromJson(response.data);
  }

  // 取得商品詳情
  Future<B2CProduct> getProduct(String productId) async {
    final response = await _apiClient.get('/b2c/products/$productId');
    return B2CProduct.fromJson(response.data);
  }

  // 取得附近團購主
  Future<List<NearbyLeaderResponse>> getNearbyLeaders({
    required double latitude,
    required double longitude,
    double radiusKm = 5.0,
  }) async {
    final response = await _apiClient.get(
      '/b2c/leaders/nearby',
      queryParameters: {
        'latitude': latitude,
        'longitude': longitude,
        'radiusKm': radiusKm,
      },
    );

    return (response.data as List)
        .map((item) => NearbyLeaderResponse.fromJson(item))
        .toList();
  }

  // 搜尋團購主 (名稱或地區)
  Future<List<NearbyLeaderResponse>> searchLeaders({
    String? name,
    String? area,
    int page = 1,
    int limit = 20,
  }) async {
    final response = await _apiClient.get(
      '/b2c/leaders/search',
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
  }

  // 取得取貨點
  Future<List<PickupPoint>> getPickupPoints({
    String? leaderId,
    double? latitude,
    double? longitude,
    double? radiusKm,
  }) async {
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
  }

  // 建立訂單
  Future<B2COrder> createOrder({
    required String productId,
    required int quantity,
    String? pickupPointId,
    String? notes,
  }) async {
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
  }

  // 取得我的訂單
  Future<List<B2COrder>> getMyOrders({
    String? status,
    int page = 1,
    int limit = 20,
  }) async {
    final response = await _apiClient.get(
      '/b2c/orders/my',
      queryParameters: {
        if (status != null) 'status': status,
        'page': page,
        'limit': limit,
      },
    );

    return (response.data as List)
        .map((item) => B2COrder.fromJson(item))
        .toList();
  }

  // 取消訂單
  Future<void> cancelOrder(String orderId) async {
    await _apiClient.put('/b2c/orders/$orderId/cancel');
  }
}

// Provider
final b2cServiceProvider = Provider<B2CService>((ref) {
  final apiClient = ref.watch(apiClientProvider);
  return B2CService(apiClient);
});

// 取貨點模型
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

// B2C 訂單模型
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
      product: json['product'] != null
          ? B2CProduct.fromJson(json['product'])
          : null,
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
