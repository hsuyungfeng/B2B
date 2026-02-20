import 'package:flutter_test/flutter_test.dart';
import 'package:shared_lib/shared_lib.dart';
import 'package:consumer_app/features/browse/data/models/product_with_distance.dart';

void main() {
  group('ProductWithDistance Model Tests', () {
    test('ProductWithDistance creation', () {
      final b2cProduct = B2CProduct(
        id: 'test_product_1',
        title: '測試商品',
        description: '測試商品描述',
        images: ['https://example.com/image.jpg'],
        basePrice: 100.0,
        retailPrice: 120.0,
        capacity: 50,
        totalOrdered: 25,
        status: 'active',
        timeStart: DateTime.now(),
        timeEnd: DateTime.now().add(const Duration(days: 3)),
        leaderId: 'leader_1',
        sourceB2BProductId: 'b2b_product_1',
        leaderName: '測試團購主',
        pickupPointId: 'pickup_1',
      );

      final productWithDistance = ProductWithDistance.fromB2CProduct(
        b2cProduct,
        distance: 2.5,
        leaderName: '測試團購主',
        category: '生鮮食品',
        unit: '份',
        specifications: {
          '產地': '台灣',
          '保存方式': '冷藏',
        },
      );

      expect(productWithDistance.id, 'test_product_1');
      expect(productWithDistance.title, '測試商品');
      expect(productWithDistance.distance, 2.5);
      expect(productWithDistance.leaderName, '測試團購主');
      expect(productWithDistance.category, '生鮮食品');
      expect(productWithDistance.unit, '份');
      expect(productWithDistance.specifications, isNotNull);
      expect(productWithDistance.specifications!['產地'], '台灣');
    });

    test('ProductWithDistance formatted distance', () {
      final b2cProduct = B2CProduct(
        id: 'test_product_2',
        title: '測試商品2',
        description: '測試商品描述2',
        images: [],
        basePrice: 200.0,
        retailPrice: 240.0,
        capacity: 100,
        totalOrdered: 50,
        status: 'active',
        timeStart: DateTime.now(),
        timeEnd: DateTime.now().add(const Duration(days: 5)),
        leaderId: 'leader_2',
        sourceB2BProductId: 'b2b_product_2',
        leaderName: '測試團購主2',
        pickupPointId: 'pickup_2',
      );

      // 測試小於 1 公里的格式化
      final product1 = ProductWithDistance.fromB2CProduct(
        b2cProduct,
        distance: 0.5,
      );
      expect(product1.formattedDistance, '500 公尺');

      // 測試大於 1 公里的格式化
      final product2 = ProductWithDistance.fromB2CProduct(
        b2cProduct,
        distance: 2.5,
      );
      expect(product2.formattedDistance, '2.5 公里');

      // 測試 null 距離的格式化
      final product3 = ProductWithDistance.fromB2CProduct(
        b2cProduct,
        distance: null,
      );
      expect(product3.formattedDistance, '未知距離');
    });

    test('ProductWithDistance progress calculation', () {
      final b2cProduct = B2CProduct(
        id: 'test_product_3',
        title: '測試商品3',
        description: '測試商品描述3',
        images: [],
        basePrice: 150.0,
        retailPrice: 180.0,
        capacity: 100,
        totalOrdered: 75,
        status: 'active',
        timeStart: DateTime.now(),
        timeEnd: DateTime.now().add(const Duration(days: 2)),
        leaderId: 'leader_3',
        sourceB2BProductId: 'b2b_product_3',
        leaderName: '測試團購主3',
        pickupPointId: 'pickup_3',
      );

      final product = ProductWithDistance.fromB2CProduct(b2cProduct);

      expect(product.progress, 0.75); // 75/100 = 0.75
      expect(product.remainingStock, 25); // 100 - 75 = 25
      expect(product.isActive, isTrue);
      expect(product.isClosed, isFalse);
      expect(product.remainingTime.inDays, greaterThan(0));
    });
  });

  group('Browse Provider Logic Tests', () {
    test('Distance filtering logic - within 5km', () {
      // 測試距離篩選邏輯
      final b2cProduct = B2CProduct(
        id: 'test_product_4',
        title: '測試商品4',
        description: '測試商品描述4',
        images: [],
        basePrice: 100.0,
        retailPrice: 120.0,
        capacity: 50,
        totalOrdered: 25,
        status: 'active',
        timeStart: DateTime.now(),
        timeEnd: DateTime.now().add(const Duration(days: 3)),
        leaderId: 'leader_4',
        sourceB2BProductId: 'b2b_product_4',
        leaderName: '測試團購主4',
        pickupPointId: 'pickup_4',
      );

      // 建立距離在 5km 內的產品
      final productWithin5km = ProductWithDistance.fromB2CProduct(
        b2cProduct,
        distance: 3.0,
      );

      // 建立距離在 5km 外的產品
      final productOutside5km = ProductWithDistance.fromB2CProduct(
        b2cProduct,
        distance: 6.0,
      );

      // 驗證距離屬性
      expect(productWithin5km.distance, 3.0);
      expect(productOutside5km.distance, 6.0);

      // 驗證是否在 5km 範圍內
      expect(productWithin5km.distance! <= 5.0, isTrue);
      expect(productOutside5km.distance! <= 5.0, isFalse);
    });

    test('Product status calculations', () {
      final b2cProduct = B2CProduct(
        id: 'test_product_5',
        title: '測試商品5',
        description: '測試商品描述5',
        images: [],
        basePrice: 200.0,
        retailPrice: 240.0,
        capacity: 100,
        totalOrdered: 100, // 已售完
        status: 'active',
        timeStart: DateTime.now(),
        timeEnd: DateTime.now().add(const Duration(days: 1)),
        leaderId: 'leader_5',
        sourceB2BProductId: 'b2b_product_5',
        leaderName: '測試團購主5',
        pickupPointId: 'pickup_5',
      );

      final product = ProductWithDistance.fromB2CProduct(b2cProduct);

      // 驗證進度計算
      expect(product.progress, 1.0); // 100/100 = 1.0
      expect(product.remainingStock, 0); // 100 - 100 = 0
      expect(product.isActive, isTrue);
      expect(product.isClosed, isFalse);
      expect(product.remainingTime.inDays, greaterThanOrEqualTo(0));
    });

    test('Product price calculations', () {
      final b2cProduct = B2CProduct(
        id: 'test_product_6',
        title: '測試商品6',
        description: '測試商品描述6',
        images: [],
        basePrice: 150.0,
        retailPrice: 180.0,
        capacity: 50,
        totalOrdered: 30,
        status: 'active',
        timeStart: DateTime.now(),
        timeEnd: DateTime.now().add(const Duration(days: 2)),
        leaderId: 'leader_6',
        sourceB2BProductId: 'b2b_product_6',
        leaderName: '測試團購主6',
        pickupPointId: 'pickup_6',
      );

      final product = ProductWithDistance.fromB2CProduct(b2cProduct);

      // 驗證價格計算
      expect(product.basePrice, 150.0);
      expect(product.price, 180.0); // retailPrice
      expect(product.profitMargin, 30.0); // 180 - 150 = 30
      expect(product.profitRate, 20.0); // (30/150) * 100 = 20%
    });
  });
}
