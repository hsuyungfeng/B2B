import 'dart:math';
import 'package:pocketbase/pocketbase.dart';
import 'package:shared_lib/shared_lib.dart';
import '../data/models/product_with_distance.dart';

/// 商品服務，負責與 PocketBase API 互動
class ProductService {
  final PocketBase _pb;

  ProductService(this._pb);

  /// 取得附近商品（5km 範圍內）
  Future<List<ProductWithDistance>> getNearbyProducts({
    required double latitude,
    required double longitude,
    double radiusKm = 5.0,
    String? category,
    String? searchQuery,
    int page = 1,
    int perPage = 20,
  }) async {
    try {
      // 建立篩選條件
      final filter = _buildFilter(
        latitude,
        longitude,
        radiusKm,
        category,
        searchQuery,
      );

      // 查詢 b2c_products collection
      final result = await _pb.collection('b2c_products').getList(
            page: page,
            perPage: perPage,
            filter: filter,
            sort: '-created', // 按建立時間倒序
          );

      // 轉換為 ProductWithDistance 列表
      final products = <ProductWithDistance>[];

      for (final record in result.items) {
        try {
          // 取得商品基本資訊
          final b2cProduct = B2CProduct.fromRecord(record);

          // 取得團購主資訊
          final leaderInfo = await getLeaderInfo(b2cProduct.leaderId);

          // 計算距離
          final distance = await _calculateDistance(
            latitude,
            longitude,
            leaderInfo,
          );

          // 建立 ProductWithDistance
          final product = ProductWithDistance.fromB2CProduct(
            b2cProduct,
            distance: distance,
            leaderName: leaderInfo['name'] as String?,
            category: record.getStringValue('category'),
            unit: record.getStringValue('unit'),
            specifications: _parseSpecifications(record),
          );

          products.add(product);
        } catch (e) {
          // 跳過有問題的商品，繼續處理其他商品
          print('處理商品失敗: ${record.id}, 錯誤: $e');
        }
      }

      // 按距離排序
      products.sort((a, b) {
        final distanceA = a.distance ?? double.infinity;
        final distanceB = b.distance ?? double.infinity;
        return distanceA.compareTo(distanceB);
      });

      return products;
    } catch (e) {
      throw Exception('取得附近商品失敗: $e');
    }
  }

  /// 取得商品詳情
  Future<ProductWithDistance> getProductDetail(String productId) async {
    try {
      // 查詢商品
      final record = await _pb.collection('b2c_products').getOne(productId);
      final b2cProduct = B2CProduct.fromRecord(record);

      // 取得團購主資訊
      final leaderInfo = await getLeaderInfo(b2cProduct.leaderId);

      // 建立 ProductWithDistance
      return ProductWithDistance.fromB2CProduct(
        b2cProduct,
        leaderName: leaderInfo['name'] as String?,
        category: record.getStringValue('category'),
        unit: record.getStringValue('unit'),
        specifications: _parseSpecifications(record),
      );
    } catch (e) {
      throw Exception('取得商品詳情失敗: $e');
    }
  }

  /// 取得團購主資訊
  Future<Map<String, dynamic>> getLeaderInfo(String leaderId) async {
    try {
      final record = await _pb.collection('leaders_auth').getOne(leaderId);

      return {
        'id': record.id,
        'name': record.getStringValue('name') ?? '團購主',
        'address': record.getStringValue('address'),
        'phone': record.getStringValue('phone'),
        'rating': record.getDoubleValue('rating') ?? 0.0,
        'totalOrders': record.getIntValue('total_orders') ?? 0,
        'latitude': record.getDoubleValue('latitude'),
        'longitude': record.getDoubleValue('longitude'),
        'avatar': record.getStringValue('avatar'),
        'description': record.getStringValue('description'),
      };
    } catch (e) {
      // 如果無法取得團購主資訊，返回預設值
      return {
        'id': leaderId,
        'name': '團購主',
        'address': null,
        'phone': null,
        'rating': 0.0,
        'totalOrders': 0,
        'latitude': null,
        'longitude': null,
        'avatar': null,
        'description': null,
      };
    }
  }

  /// 建立篩選條件
  String _buildFilter(
    double latitude,
    double longitude,
    double radiusKm,
    String? category,
    String? searchQuery,
  ) {
    final filters = <String>[];

    // 狀態篩選：只顯示 active 的商品
    filters.add('status = "active"');

    // 時間篩選：只顯示未結束的商品
    filters.add('time_end > @now');

    // 類別篩選
    if (category != null && category != '全部') {
      filters.add('category = "$category"');
    }

    // 搜尋篩選
    if (searchQuery != null && searchQuery.isNotEmpty) {
      filters.add('title ~ "$searchQuery"');
    }

    // 距離篩選（需要 PostGIS 支援）
    // 這裡先註解，等後端支援 PostGIS 後再啟用
    // filters.add('ST_DWithin(location, ST_MakePoint($longitude, $latitude)::geography, ${radiusKm * 1000})');

    return filters.join(' && ');
  }

  /// 計算距離
  Future<double?> _calculateDistance(
    double userLatitude,
    double userLongitude,
    Map<String, dynamic> leaderInfo,
  ) async {
    final leaderLatitude = leaderInfo['latitude'] as double?;
    final leaderLongitude = leaderInfo['longitude'] as double?;

    if (leaderLatitude == null || leaderLongitude == null) {
      return null;
    }

    // 使用 Haversine 公式計算距離（公里）
    const earthRadius = 6371.0;

    final dLat = _toRadians(leaderLatitude - userLatitude);
    final dLng = _toRadians(leaderLongitude - userLongitude);

    final a = sin(dLat / 2) * sin(dLat / 2) +
        cos(_toRadians(userLatitude)) *
            cos(_toRadians(leaderLatitude)) *
            sin(dLng / 2) *
            sin(dLng / 2);

    final c = 2 * atan2(sqrt(a), sqrt(1 - a));

    return earthRadius * c;
  }

  /// 解析規格資訊
  Map<String, dynamic>? _parseSpecifications(RecordModel record) {
    try {
      final specsJson = record.getStringValue('specifications');
      if (specsJson == null || specsJson.isEmpty) {
        return null;
      }

      // 假設 specifications 是 JSON 字符串
      // 這裡需要根據實際的資料格式進行解析
      return {
        '產地': record.getStringValue('origin') ?? '台灣',
        '保存方式': record.getStringValue('storage_method') ?? '常溫保存',
        '有效期限': record.getStringValue('expiry_date') ?? '30天',
        '重量': record.getStringValue('weight') ?? '約500g',
      };
    } catch (e) {
      return null;
    }
  }

  /// 角度轉弧度
  double _toRadians(double degrees) {
    return degrees * 3.141592653589793 / 180;
  }

  /// 搜尋商品
  Future<List<ProductWithDistance>> searchProducts({
    required String query,
    int page = 1,
    int perPage = 20,
  }) async {
    try {
      final filter = 'title ~ "$query" && status = "active" && time_end > @now';

      final result = await _pb.collection('b2c_products').getList(
            page: page,
            perPage: perPage,
            filter: filter,
            sort: '-created',
          );

      final products = <ProductWithDistance>[];

      for (final record in result.items) {
        try {
          final b2cProduct = B2CProduct.fromRecord(record);
          final leaderInfo = await getLeaderInfo(b2cProduct.leaderId);

          final product = ProductWithDistance.fromB2CProduct(
            b2cProduct,
            leaderName: leaderInfo['name'] as String?,
            category: record.getStringValue('category'),
            unit: record.getStringValue('unit'),
            specifications: _parseSpecifications(record),
          );

          products.add(product);
        } catch (e) {
          print('處理搜尋結果失敗: ${record.id}, 錯誤: $e');
        }
      }

      return products;
    } catch (e) {
      throw Exception('搜尋商品失敗: $e');
    }
  }

  /// 取得熱門商品
  Future<List<ProductWithDistance>> getPopularProducts({
    int limit = 10,
  }) async {
    try {
      final filter = 'status = "active" && time_end > @now';
      final sort = '-total_ordered'; // 按銷售量倒序

      final result = await _pb.collection('b2c_products').getList(
            page: 1,
            perPage: limit,
            filter: filter,
            sort: sort,
          );

      final products = <ProductWithDistance>[];

      for (final record in result.items) {
        try {
          final b2cProduct = B2CProduct.fromRecord(record);
          final leaderInfo = await getLeaderInfo(b2cProduct.leaderId);

          final product = ProductWithDistance.fromB2CProduct(
            b2cProduct,
            leaderName: leaderInfo['name'] as String?,
            category: record.getStringValue('category'),
            unit: record.getStringValue('unit'),
            specifications: _parseSpecifications(record),
          );

          products.add(product);
        } catch (e) {
          print('處理熱門商品失敗: ${record.id}, 錯誤: $e');
        }
      }

      return products;
    } catch (e) {
      throw Exception('取得熱門商品失敗: $e');
    }
  }

  /// 取得推薦商品（基於類別）
  Future<List<ProductWithDistance>> getRecommendedProducts({
    required String category,
    int limit = 5,
  }) async {
    try {
      final filter =
          'category = "$category" && status = "active" && time_end > @now';
      final sort = '-created'; // 按建立時間倒序

      final result = await _pb.collection('b2c_products').getList(
            page: 1,
            perPage: limit,
            filter: filter,
            sort: sort,
          );

      final products = <ProductWithDistance>[];

      for (final record in result.items) {
        try {
          final b2cProduct = B2CProduct.fromRecord(record);
          final leaderInfo = await getLeaderInfo(b2cProduct.leaderId);

          final product = ProductWithDistance.fromB2CProduct(
            b2cProduct,
            leaderName: leaderInfo['name'] as String?,
            category: record.getStringValue('category'),
            unit: record.getStringValue('unit'),
            specifications: _parseSpecifications(record),
          );

          products.add(product);
        } catch (e) {
          print('處理推薦商品失敗: ${record.id}, 錯誤: $e');
        }
      }

      return products;
    } catch (e) {
      throw Exception('取得推薦商品失敗: $e');
    }
  }
}
