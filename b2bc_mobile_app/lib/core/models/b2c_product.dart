// B2C 商品模型
class B2CProduct {
  final String id;
  final String leaderId;
  final String? sourceB2bProductId;
  final String title;
  final String? description;
  final List<String> images;
  final double retailPrice;
  final int capacity;
  final int totalOrdered;
  final String status;
  final DateTime? timeStart;
  final DateTime? timeEnd;
  final DateTime createdAt;
  final DateTime updatedAt;

  // 團購主資訊
  final String? leaderName;
  final String? leaderArea;
  final double? leaderLatitude;
  final double? leaderLongitude;
  final double? leaderRating;

  // 計算欄位
  final int? remainingQuantity;
  final double? distanceKm; // 距離（公里）

  B2CProduct({
    required this.id,
    required this.leaderId,
    this.sourceB2bProductId,
    required this.title,
    this.description,
    required this.images,
    required this.retailPrice,
    required this.capacity,
    required this.totalOrdered,
    required this.status,
    this.timeStart,
    this.timeEnd,
    required this.createdAt,
    required this.updatedAt,
    this.leaderName,
    this.leaderArea,
    this.leaderLatitude,
    this.leaderLongitude,
    this.leaderRating,
    this.remainingQuantity,
    this.distanceKm,
  });

  factory B2CProduct.fromJson(Map<String, dynamic> json) {
    return B2CProduct(
      id: json['id'],
      leaderId: json['leaderId'],
      sourceB2bProductId: json['sourceB2bProductId'],
      title: json['title'],
      description: json['description'],
      images: List<String>.from(json['images'] ?? []),
      retailPrice: (json['retailPrice'] as num).toDouble(),
      capacity: json['capacity'],
      totalOrdered: json['totalOrdered'],
      status: json['status'],
      timeStart: json['timeStart'] != null
          ? DateTime.parse(json['timeStart'])
          : null,
      timeEnd: json['timeEnd'] != null ? DateTime.parse(json['timeEnd']) : null,
      createdAt: DateTime.parse(json['createdAt']),
      updatedAt: DateTime.parse(json['updatedAt']),
      leaderName: json['leaderName'],
      leaderArea: json['leaderArea'],
      leaderLatitude: json['leaderLatitude'] != null
          ? (json['leaderLatitude'] as num).toDouble()
          : null,
      leaderLongitude: json['leaderLongitude'] != null
          ? (json['leaderLongitude'] as num).toDouble()
          : null,
      leaderRating: json['leaderRating'] != null
          ? (json['leaderRating'] as num).toDouble()
          : null,
      remainingQuantity: json['remainingQuantity'],
      distanceKm: json['distanceKm'] != null
          ? (json['distanceKm'] as num).toDouble()
          : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'leaderId': leaderId,
      'sourceB2bProductId': sourceB2bProductId,
      'title': title,
      'description': description,
      'images': images,
      'retailPrice': retailPrice,
      'capacity': capacity,
      'totalOrdered': totalOrdered,
      'status': status,
      'timeStart': timeStart?.toIso8601String(),
      'timeEnd': timeEnd?.toIso8601String(),
      'createdAt': createdAt.toIso8601String(),
      'updatedAt': updatedAt.toIso8601String(),
      'leaderName': leaderName,
      'leaderArea': leaderArea,
      'leaderLatitude': leaderLatitude,
      'leaderLongitude': leaderLongitude,
      'leaderRating': leaderRating,
      'remainingQuantity': remainingQuantity,
      'distanceKm': distanceKm,
    };
  }

  // 檢查商品是否可用
  bool get isAvailable => status == 'active';

  // 檢查是否在銷售時間內
  bool get isInSalePeriod {
    final now = DateTime.now();
    if (timeStart != null && now.isBefore(timeStart!)) return false;
    if (timeEnd != null && now.isAfter(timeEnd!)) return false;
    return true;
  }

  // 檢查是否有庫存
  bool get hasStock => remainingQuantity != null && remainingQuantity! > 0;

  // 取得主要圖片
  String? get mainImage => images.isNotEmpty ? images.first : null;

  // 計算折扣（如果有原價）
  double? get discountPercentage {
    // 這裡可以根據業務邏輯計算折扣
    return null;
  }

  // 建立帶有距離的商品
  B2CProduct withDistance(double distanceKm) {
    return B2CProduct(
      id: id,
      leaderId: leaderId,
      sourceB2bProductId: sourceB2bProductId,
      title: title,
      description: description,
      images: images,
      retailPrice: retailPrice,
      capacity: capacity,
      totalOrdered: totalOrdered,
      status: status,
      timeStart: timeStart,
      timeEnd: timeEnd,
      createdAt: createdAt,
      updatedAt: updatedAt,
      leaderName: leaderName,
      leaderArea: leaderArea,
      leaderLatitude: leaderLatitude,
      leaderLongitude: leaderLongitude,
      leaderRating: leaderRating,
      remainingQuantity: remainingQuantity,
      distanceKm: distanceKm,
    );
  }
}

// B2C 商品搜尋請求
class B2CProductSearchRequest {
  final double? latitude;
  final double? longitude;
  final double? radiusKm;
  final String? category;
  final String? keyword;
  final String? sortBy;
  final bool? ascending;
  final int page;
  final int limit;

  B2CProductSearchRequest({
    this.latitude,
    this.longitude,
    this.radiusKm = 5.0, // 預設 5km
    this.category,
    this.keyword,
    this.sortBy,
    this.ascending = true,
    this.page = 1,
    this.limit = 20,
  });

  Map<String, dynamic> toJson() {
    return {
      if (latitude != null) 'latitude': latitude,
      if (longitude != null) 'longitude': longitude,
      if (radiusKm != null) 'radiusKm': radiusKm,
      if (category != null) 'category': category,
      if (keyword != null) 'keyword': keyword,
      if (sortBy != null) 'sortBy': sortBy,
      if (ascending != null) 'ascending': ascending,
      'page': page,
      'limit': limit,
    };
  }
}

// B2C 商品搜尋回應
class B2CProductSearchResponse {
  final List<B2CProduct> products;
  final int total;
  final int page;
  final int limit;
  final int totalPages;

  B2CProductSearchResponse({
    required this.products,
    required this.total,
    required this.page,
    required this.limit,
    required this.totalPages,
  });

  factory B2CProductSearchResponse.fromJson(Map<String, dynamic> json) {
    return B2CProductSearchResponse(
      products: (json['products'] as List)
          .map((item) => B2CProduct.fromJson(item))
          .toList(),
      total: json['total'],
      page: json['page'],
      limit: json['limit'],
      totalPages: json['totalPages'],
    );
  }
}

// 附近團購主回應
class NearbyLeaderResponse {
  final String userId;
  final String name;
  final String? area;
  final double latitude;
  final double longitude;
  final double distanceKm;
  final double? rating;

  NearbyLeaderResponse({
    required this.userId,
    required this.name,
    this.area,
    required this.latitude,
    required this.longitude,
    required this.distanceKm,
    this.rating,
  });

  factory NearbyLeaderResponse.fromJson(Map<String, dynamic> json) {
    return NearbyLeaderResponse(
      userId: json['userId'],
      name: json['name'],
      area: json['area'],
      latitude: (json['latitude'] as num).toDouble(),
      longitude: (json['longitude'] as num).toDouble(),
      distanceKm: (json['distanceKm'] as num).toDouble(),
      rating: json['rating'] != null
          ? (json['rating'] as num).toDouble()
          : null,
    );
  }
}
