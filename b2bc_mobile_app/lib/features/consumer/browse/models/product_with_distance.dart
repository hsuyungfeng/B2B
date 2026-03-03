import 'package:b2bc_mobile_app/core/models/b2c_product.dart';

/// 包含距離資訊的商品
class ProductWithDistance {
  final B2CProduct product;
  final double? distance; // 單位：公尺
  final double? leaderLatitude;
  final double? leaderLongitude;

  const ProductWithDistance({
    required this.product,
    this.distance,
    this.leaderLatitude,
    this.leaderLongitude,
  });

  /// 是否在 5km 範圍內
  bool get isWithin5Km => distance != null && distance! <= 5000;

  /// 格式化距離顯示
  String get formattedDistance {
    if (distance == null) return '未知距離';
    if (distance! < 1000) {
      return '${distance!.toStringAsFixed(0)} 公尺';
    } else {
      return '${(distance! / 1000).toStringAsFixed(1)} 公里';
    }
  }

  /// 複製並更新
  ProductWithDistance copyWith({
    B2CProduct? product,
    double? distance,
    double? leaderLatitude,
    double? leaderLongitude,
  }) {
    return ProductWithDistance(
      product: product ?? this.product,
      distance: distance ?? this.distance,
      leaderLatitude: leaderLatitude ?? this.leaderLatitude,
      leaderLongitude: leaderLongitude ?? this.leaderLongitude,
    );
  }

  @override
  String toString() {
    return 'ProductWithDistance(product: ${product.title}, distance: $distance, leaderLat: $leaderLatitude, leaderLng: $leaderLongitude)';
  }
}
