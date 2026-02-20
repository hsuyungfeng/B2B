import 'package:shared_lib/shared_lib.dart';

/// 擴展的 B2C 商品模型，包含距離和團購主資訊
class ProductWithDistance {
  final B2CProduct product;
  final double? distance;
  final String? leaderName;
  final String? category;
  final String? unit;
  final Map<String, dynamic>? specifications;
  final double? leaderLatitude;
  final double? leaderLongitude;
  final String? leaderAddress;
  final String? leaderPhone;
  final double? leaderRating;
  final int? leaderTotalOrders;
  final String? leaderAvatar;
  final String? leaderDescription;

  ProductWithDistance({
    required this.product,
    this.distance,
    this.leaderName,
    this.category,
    this.unit,
    this.specifications,
    this.leaderLatitude,
    this.leaderLongitude,
    this.leaderAddress,
    this.leaderPhone,
    this.leaderRating,
    this.leaderTotalOrders,
    this.leaderAvatar,
    this.leaderDescription,
  });

  factory ProductWithDistance.fromB2CProduct(
    B2CProduct product, {
    double? distance,
    String? leaderName,
    String? category,
    String? unit,
    Map<String, dynamic>? specifications,
    double? leaderLatitude,
    double? leaderLongitude,
    String? leaderAddress,
    String? leaderPhone,
    double? leaderRating,
    int? leaderTotalOrders,
    String? leaderAvatar,
    String? leaderDescription,
  }) {
    return ProductWithDistance(
      product: product,
      distance: distance,
      leaderName: leaderName,
      category: category,
      unit: unit,
      specifications: specifications,
      leaderLatitude: leaderLatitude,
      leaderLongitude: leaderLongitude,
      leaderAddress: leaderAddress,
      leaderPhone: leaderPhone,
      leaderRating: leaderRating,
      leaderTotalOrders: leaderTotalOrders,
      leaderAvatar: leaderAvatar,
      leaderDescription: leaderDescription,
    );
  }

  /// 從 JSON 建立 ProductWithDistance
  factory ProductWithDistance.fromJson(Map<String, dynamic> json) {
    final productJson = json['product'] as Map<String, dynamic>;
    final b2cProduct = B2CProduct.fromJson(productJson);

    return ProductWithDistance(
      product: b2cProduct,
      distance: json['distance'] as double?,
      leaderName: json['leaderName'] as String?,
      category: json['category'] as String?,
      unit: json['unit'] as String?,
      specifications: json['specifications'] as Map<String, dynamic>?,
      leaderLatitude: json['leaderLatitude'] as double?,
      leaderLongitude: json['leaderLongitude'] as double?,
      leaderAddress: json['leaderAddress'] as String?,
      leaderPhone: json['leaderPhone'] as String?,
      leaderRating: json['leaderRating'] as double?,
      leaderTotalOrders: json['leaderTotalOrders'] as int?,
      leaderAvatar: json['leaderAvatar'] as String?,
      leaderDescription: json['leaderDescription'] as String?,
    );
  }

  /// 從團購主資訊建立 ProductWithDistance
  factory ProductWithDistance.fromB2CProductAndLeaderInfo(
    B2CProduct product,
    Map<String, dynamic> leaderInfo, {
    double? distance,
    String? category,
    String? unit,
    Map<String, dynamic>? specifications,
  }) {
    return ProductWithDistance(
      product: product,
      distance: distance,
      leaderName: leaderInfo['name'] as String?,
      category: category,
      unit: unit,
      specifications: specifications,
      leaderLatitude: leaderInfo['latitude'] as double?,
      leaderLongitude: leaderInfo['longitude'] as double?,
      leaderAddress: leaderInfo['address'] as String?,
      leaderPhone: leaderInfo['phone'] as String?,
      leaderRating: leaderInfo['rating'] as double?,
      leaderTotalOrders: leaderInfo['totalOrders'] as int?,
      leaderAvatar: leaderInfo['avatar'] as String?,
      leaderDescription: leaderInfo['description'] as String?,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'product': product.toJson(),
      'distance': distance,
      'leaderName': leaderName,
      'category': category,
      'unit': unit,
      'specifications': specifications,
      'leaderLatitude': leaderLatitude,
      'leaderLongitude': leaderLongitude,
      'leaderAddress': leaderAddress,
      'leaderPhone': leaderPhone,
      'leaderRating': leaderRating,
      'leaderTotalOrders': leaderTotalOrders,
      'leaderAvatar': leaderAvatar,
      'leaderDescription': leaderDescription,
    };
  }

  // 方便屬性
  String get id => product.id;
  String get title => product.title;
  String? get description => product.description;
  List<String> get images => product.images;
  double get price => product.retailPrice;
  double get basePrice => product.basePrice;
  int get capacity => product.capacity;
  int get totalOrdered => product.totalOrdered;
  String get status => product.status;
  DateTime get timeStart => product.timeStart;
  DateTime get timeEnd => product.timeEnd;
  String get leaderId => product.leaderId;
  double get profitMargin => product.profitMargin;
  double get profitRate => product.profitRate;

  // 團購主資訊
  bool get hasLeaderLocation =>
      leaderLatitude != null && leaderLongitude != null;
  bool get hasLeaderContact => leaderPhone != null || leaderAddress != null;
  bool get hasLeaderRating => leaderRating != null && leaderRating! > 0;

  // 計算屬性
  bool get isActive => product.status == 'active';
  bool get isClosed => DateTime.now().isAfter(timeEnd);
  Duration get remainingTime => timeEnd.difference(DateTime.now());
  double get progress => capacity > 0 ? totalOrdered / capacity : 0.0;
  int get remainingStock => capacity - totalOrdered;

  /// 格式化距離顯示
  String get formattedDistance {
    if (distance == null) return '未知距離';
    if (distance! < 1) return '${(distance! * 1000).round()} 公尺';
    return '${distance!.toStringAsFixed(1)} 公里';
  }

  /// 格式化團購主評分
  String get formattedLeaderRating {
    if (leaderRating == null) return '尚未評分';
    return '${leaderRating!.toStringAsFixed(1)} 分';
  }

  /// 格式化團購主訂單數
  String get formattedLeaderTotalOrders {
    if (leaderTotalOrders == null) return '0 筆訂單';
    if (leaderTotalOrders! < 1000) return '$leaderTotalOrders 筆訂單';
    return '${(leaderTotalOrders! / 1000).toStringAsFixed(1)}k 筆訂單';
  }

  /// 獲取團購主完整資訊
  Map<String, dynamic> get leaderInfo {
    return {
      'id': leaderId,
      'name': leaderName ?? '團購主',
      'address': leaderAddress,
      'phone': leaderPhone,
      'rating': leaderRating,
      'totalOrders': leaderTotalOrders,
      'latitude': leaderLatitude,
      'longitude': leaderLongitude,
      'avatar': leaderAvatar,
      'description': leaderDescription,
    };
  }

  /// 複製並更新
  ProductWithDistance copyWith({
    B2CProduct? product,
    double? distance,
    String? leaderName,
    String? category,
    String? unit,
    Map<String, dynamic>? specifications,
    double? leaderLatitude,
    double? leaderLongitude,
    String? leaderAddress,
    String? leaderPhone,
    double? leaderRating,
    int? leaderTotalOrders,
    String? leaderAvatar,
    String? leaderDescription,
  }) {
    return ProductWithDistance(
      product: product ?? this.product,
      distance: distance ?? this.distance,
      leaderName: leaderName ?? this.leaderName,
      category: category ?? this.category,
      unit: unit ?? this.unit,
      specifications: specifications ?? this.specifications,
      leaderLatitude: leaderLatitude ?? this.leaderLatitude,
      leaderLongitude: leaderLongitude ?? this.leaderLongitude,
      leaderAddress: leaderAddress ?? this.leaderAddress,
      leaderPhone: leaderPhone ?? this.leaderPhone,
      leaderRating: leaderRating ?? this.leaderRating,
      leaderTotalOrders: leaderTotalOrders ?? this.leaderTotalOrders,
      leaderAvatar: leaderAvatar ?? this.leaderAvatar,
      leaderDescription: leaderDescription ?? this.leaderDescription,
    );
  }
}
