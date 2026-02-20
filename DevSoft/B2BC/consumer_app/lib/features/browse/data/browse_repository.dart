import 'dart:math';

import 'package:pocketbase/pocketbase.dart';
import 'package:shared_lib/shared_lib.dart';

import 'models/product_with_distance.dart';

class BrowseRepository {
  final PocketBase _pb;

  BrowseRepository(this._pb);

  // 取得附近商品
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
      // 這裡需要實作實際的距離計算邏輯
      // 目前先返回模擬數據

      // 模擬從 PocketBase 取得數據
      // final result = await _pb.collection('b2c_products').getList(
      //   page: page,
      //   perPage: perPage,
      //   filter: _buildFilter(latitude, longitude, radiusKm, category, searchQuery),
      //   sort: 'distance',
      // );

      // 暫時返回模擬數據
      return _generateMockProducts(latitude, longitude);
    } catch (e) {
      throw Exception('取得商品失敗: $e');
    }
  }

  // 取得商品詳情
  Future<ProductWithDistance> getProductDetail(String productId) async {
    try {
      // 模擬從 PocketBase 取得數據
      // final record = await _pb.collection('b2c_products').getOne(productId);
      // final product = B2CProduct.fromRecord(record);
      // return ProductWithDistance.fromB2CProduct(product);

      // 暫時返回模擬數據
      return _generateMockProduct(productId);
    } catch (e) {
      throw Exception('取得商品詳情失敗: $e');
    }
  }

  // 取得團購主資訊
  Future<Map<String, dynamic>> getLeaderInfo(String leaderId) async {
    try {
      // 模擬從 PocketBase 取得數據
      // final record = await _pb.collection('leaders_auth').getOne(leaderId);
      // return record.toJson();

      // 暫時返回模擬數據
      return {
        'id': leaderId,
        'name': '陽光農場團購主',
        'address': '台北市信義區信義路五段7號',
        'phone': '0912-345-678',
        'rating': 4.8,
        'totalOrders': 156,
        'latitude': 25.0330,
        'longitude': 121.5654,
      };
    } catch (e) {
      throw Exception('取得團購主資訊失敗: $e');
    }
  }

  // 建立篩選條件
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
    // 這裡需要實作實際的距離計算邏輯
    // filters.add('ST_DWithin(location, ST_MakePoint($longitude, $latitude)::geography, ${radiusKm * 1000})');

    return filters.join(' && ');
  }

  // 生成模擬商品數據
  List<ProductWithDistance> _generateMockProducts(
      double latitude, double longitude) {
    final random = Random();
    final products = <ProductWithDistance>[];
    final categories = ['生鮮食品', '生活用品', '飲料零食', '美妝保養', '家用電器'];
    const leaderNames = ['陽光農場', '快樂廚房', '健康生活', '優質選品', '新鮮直送'];

    for (int i = 0; i < 15; i++) {
      final category = categories[i % categories.length];
      final leaderName = leaderNames[i % leaderNames.length];

      // 生成隨機距離（0.5-5km）
      final distance = 0.5 + random.nextDouble() * 4.5;

      // 生成隨機價格
      final basePrice = 100 + random.nextDouble() * 400;
      final retailPrice = basePrice * (1.2 + random.nextDouble() * 0.3);

      // 生成隨機庫存和銷售量
      final stock = 20 + random.nextInt(50);
      final sold = random.nextInt(stock);

      final b2cProduct = B2CProduct(
        id: 'product_$i',
        title: '$category範例商品 $i',
        description: '這是$category的範例商品描述，品質優良，價格實惠。',
        images: ['https://via.placeholder.com/400x300'],
        basePrice: basePrice,
        retailPrice: retailPrice,
        capacity: stock + sold,
        totalOrdered: sold,
        status: 'active',
        timeStart: DateTime.now().subtract(Duration(days: random.nextInt(3))),
        timeEnd: DateTime.now().add(Duration(days: 2 + random.nextInt(5))),
        leaderId: 'leader_${i % 5}',
        sourceB2BProductId: 'b2b_product_${random.nextInt(100)}',
        leaderName: '$leaderName團購主',
        pickupPointId: 'pickup_${random.nextInt(10)}',
      );

      final product = ProductWithDistance.fromB2CProduct(
        b2cProduct,
        distance: distance,
        leaderName: '$leaderName團購主',
        category: category,
        unit: '份',
        specifications: {
          '產地': '台灣',
          '保存方式': '常溫保存',
          '有效期限': '30天',
          '重量': '約500g',
        },
      );

      products.add(product);
    }

    // 按距離排序
    products.sort((a, b) => (a.distance ?? 0).compareTo(b.distance ?? 0));

    return products;
  }

  // 生成模擬單一商品
  ProductWithDistance _generateMockProduct(String productId) {
    final random = Random();
    final index = int.tryParse(productId.split('_').last) ?? 0;
    final categories = ['生鮮食品', '生活用品', '飲料零食', '美妝保養', '家用電器'];
    final category = categories[index % categories.length];

    final basePrice = 100 + random.nextDouble() * 400;
    final retailPrice = basePrice * 1.3;
    final stock = 20 + random.nextInt(50);
    final sold = random.nextInt(stock);

    final b2cProduct = B2CProduct(
      id: productId,
      title: '$category範例商品 $index',
      description: '這是$category的詳細商品描述，包含完整的商品資訊和規格說明。商品品質優良，經過嚴格檢驗，保證讓您滿意。',
      images: [
        'https://via.placeholder.com/400x300',
        'https://via.placeholder.com/400x300/FF5733',
        'https://via.placeholder.com/400x300/33FF57',
        'https://via.placeholder.com/400x300/3357FF',
      ],
      basePrice: basePrice,
      retailPrice: retailPrice,
      capacity: stock + sold,
      totalOrdered: sold,
      status: 'active',
      timeStart: DateTime.now().subtract(const Duration(days: 1)),
      timeEnd: DateTime.now().add(const Duration(days: 3, hours: 5)),
      leaderId: 'leader_${index % 5}',
      sourceB2BProductId: 'b2b_product_${random.nextInt(100)}',
      leaderName: '陽光農場團購主',
      pickupPointId: 'pickup_${random.nextInt(10)}',
    );

    return ProductWithDistance.fromB2CProduct(
      b2cProduct,
      distance: 1.5 + random.nextDouble() * 3.5,
      leaderName: '陽光農場團購主',
      category: category,
      unit: '份',
      specifications: {
        '產地': '台灣',
        '保存方式': '常溫保存',
        '有效期限': '30天',
        '重量': '約500g',
        '包裝': '真空包裝',
        '認證': '有機認證',
      },
    );
  }

  // 計算兩個坐標之間的距離（Haversine 公式）
  static double calculateDistance(
    double lat1,
    double lng1,
    double lat2,
    double lng2,
  ) {
    const earthRadius = 6371.0; // 地球半徑（公里）

    final dLat = _toRadians(lat2 - lat1);
    final dLng = _toRadians(lng2 - lng1);

    final a = sin(dLat / 2) * sin(dLat / 2) +
        cos(_toRadians(lat1)) *
            cos(_toRadians(lat2)) *
            sin(dLng / 2) *
            sin(dLng / 2);

    final c = 2 * atan2(sqrt(a), sqrt(1 - a));

    return earthRadius * c;
  }

  static double _toRadians(double degrees) {
    return degrees * pi / 180;
  }
}
