import 'package:flutter_test/flutter_test.dart';
import 'package:consumer_app/features/location/utils/distance_calculator.dart';

void main() {
  group('DistanceCalculator Tests', () {
    test('Haversine distance calculation - same point', () {
      // 相同點距離應為 0
      final distance = DistanceCalculator.calculateHaversineDistance(
        25.0330, // 台北 101 緯度
        121.5654, // 台北 101 經度
        25.0330, // 相同緯度
        121.5654, // 相同經度
      );

      expect(distance, closeTo(0.0, 0.1));
    });

    test('Haversine distance calculation - known distance', () {
      // 台北 101 到 中正紀念堂的距離約 4.5 公里
      final distance = DistanceCalculator.calculateHaversineDistance(
        25.0330, // 台北 101 緯度
        121.5654, // 台北 101 經度
        25.0344, // 中正紀念堂緯度
        121.5200, // 中正紀念堂經度
      );

      // 距離應該在 4-5 公里之間
      expect(distance, greaterThan(4000)); // 大於 4 公里
      expect(distance, lessThan(5000)); // 小於 5 公里
    });

    test('isWithin5Km - within range', () {
      // 台北 101 到 中正紀念堂在 5km 範圍內
      final isWithin = DistanceCalculator.isWithin5Km(
        userLatitude: 25.0330,
        userLongitude: 121.5654,
        targetLatitude: 25.0344,
        targetLongitude: 121.5200,
      );

      expect(isWithin, isTrue);
    });

    test('isWithin5Km - outside range', () {
      // 台北到高雄距離約 300 公里，不在 5km 範圍內
      final isWithin = DistanceCalculator.isWithin5Km(
        userLatitude: 25.0330, // 台北
        userLongitude: 121.5654,
        targetLatitude: 22.6200, // 高雄
        targetLongitude: 120.3010,
      );

      expect(isWithin, isFalse);
    });

    test('formatDistance - less than 1km', () {
      final formatted = DistanceCalculator.formatDistance(500);
      expect(formatted, '500 公尺');
    });

    test('formatDistance - between 1-10km', () {
      final formatted = DistanceCalculator.formatDistance(2500);
      expect(formatted, '2.5 公里');
    });

    test('formatDistance - more than 10km', () {
      final formatted = DistanceCalculator.formatDistance(15000);
      expect(formatted, '15 公里');
    });

    test('calculateBearing - north direction', () {
      // 從原點向北的方位角應該是 0 度
      final bearing = DistanceCalculator.calculateBearing(
        0, 0, // 原點
        1, 0, // 向北 1 度
      );

      expect(bearing, closeTo(0.0, 1.0));
    });

    test('calculateMidpoint - between two points', () {
      final midpoint = DistanceCalculator.calculateMidpoint(
        25.0330, 121.5654, // 台北 101
        25.0344, 121.5200, // 中正紀念堂
      );

      expect(midpoint['latitude'], isNotNull);
      expect(midpoint['longitude'], isNotNull);
      expect(midpoint['latitude']!, greaterThan(25.0330));
      expect(midpoint['latitude']!, lessThan(25.0344));
      expect(midpoint['longitude']!, greaterThan(121.5200));
      expect(midpoint['longitude']!, lessThan(121.5654));
    });

    test('estimateWalkingTime - 1km distance', () {
      final walkingTime = DistanceCalculator.estimateWalkingTime(1000);
      // 1km 步行時間約 12 分鐘 (1000 / 83.33)
      expect(walkingTime, closeTo(12.0, 1.0));
    });

    test('estimateDrivingTime - 5km distance', () {
      final drivingTime = DistanceCalculator.estimateDrivingTime(5000);
      // 5km 開車時間約 7.5 分鐘 (5000 / 666.67)
      expect(drivingTime, closeTo(7.5, 0.5));
    });
  });

  group('5km Range Filter Tests', () {
    test('Filter products within 5km range', () {
      // 模擬用戶位置（台北 101）
      final userLat = 25.0330;
      final userLon = 121.5654;

      // 模擬商品位置
      final products = [
        _ProductLocation(lat: 25.0335, lon: 121.5640, name: '信義店'), // 約 0.2km
        _ProductLocation(lat: 25.0340, lon: 121.5600, name: '市政府店'), // 約 0.5km
        _ProductLocation(lat: 25.0400, lon: 121.5500, name: '松山店'), // 約 1.5km
        _ProductLocation(lat: 25.0500, lon: 121.5000, name: '萬華店'), // 約 6km
        _ProductLocation(lat: 22.6200, lon: 120.3010, name: '高雄店'), // 約 300km
      ];

      // 篩選 5km 範圍內的商品
      final within5km = products.where((product) {
        return DistanceCalculator.isWithin5Km(
          userLatitude: userLat,
          userLongitude: userLon,
          targetLatitude: product.lat,
          targetLongitude: product.lon,
        );
      }).toList();

      // 應該只有前三個在 5km 範圍內
      expect(within5km.length, 3);
      expect(within5km[0].name, '信義店');
      expect(within5km[1].name, '市政府店');
      expect(within5km[2].name, '松山店');
    });

    test('Sort products by distance', () {
      // 模擬用戶位置（台北 101）
      final userLat = 25.0330;
      final userLon = 121.5654;

      // 模擬商品位置
      final products = [
        _ProductLocation(lat: 25.0500, lon: 121.5000, name: '萬華店'), // 約 6km
        _ProductLocation(lat: 25.0335, lon: 121.5640, name: '信義店'), // 約 0.2km
        _ProductLocation(lat: 25.0400, lon: 121.5500, name: '松山店'), // 約 1.5km
      ];

      // 計算每個商品的距離
      final productsWithDistance = products.map((product) {
        final distance = DistanceCalculator.calculateHaversineDistance(
          userLat,
          userLon,
          product.lat,
          product.lon,
        );
        return _ProductWithDistance(product: product, distance: distance);
      }).toList();

      // 按距離排序
      productsWithDistance.sort((a, b) => a.distance.compareTo(b.distance));

      // 檢查排序結果
      expect(productsWithDistance[0].product.name, '信義店');
      expect(productsWithDistance[1].product.name, '松山店');
      expect(productsWithDistance[2].product.name, '萬華店');

      // 檢查距離
      expect(productsWithDistance[0].distance,
          lessThan(productsWithDistance[1].distance));
      expect(productsWithDistance[1].distance,
          lessThan(productsWithDistance[2].distance));
    });
  });
}

class _ProductLocation {
  final double lat;
  final double lon;
  final String name;

  const _ProductLocation({
    required this.lat,
    required this.lon,
    required this.name,
  });
}

class _ProductWithDistance {
  final _ProductLocation product;
  final double distance;

  const _ProductWithDistance({
    required this.product,
    required this.distance,
  });
}
