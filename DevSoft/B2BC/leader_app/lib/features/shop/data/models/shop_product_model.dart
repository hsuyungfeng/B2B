import 'package:shared_lib/shared_lib.dart';

class ShopProduct {
  final String id;
  final String leaderId;
  final String? sourceB2BProductId; // 關聯的上游 B2B 商品 ID
  final String title;
  final String description;
  final List<String> images;
  final double purchasePrice; // 進貨價 (從供應商購買的價格)
  final double retailPrice; // 零售價 (賣給消費者的價格)
  final int stock; // 庫存量
  final int soldCount; // 已售數量
  final String status; // active, paused, sold_out, archived
  final DateTime createdAt;
  final DateTime updatedAt;
  final List<PriceTier> priceTiers; // B2C 階梯定價

  ShopProduct({
    required this.id,
    required this.leaderId,
    this.sourceB2BProductId,
    required this.title,
    required this.description,
    this.images = const [],
    required this.purchasePrice,
    required this.retailPrice,
    this.stock = 0,
    this.soldCount = 0,
    this.status = 'active',
    required this.createdAt,
    required this.updatedAt,
    this.priceTiers = const [],
  });

  factory ShopProduct.fromJson(Map<String, dynamic> json) {
    return ShopProduct(
      id: json['id'] ?? '',
      leaderId: json['leader_id'] ?? '',
      sourceB2BProductId: json['source_b2b_product_id'],
      title: json['title'] ?? '',
      description: json['description'] ?? '',
      images: (json['images'] as List<dynamic>?)?.cast<String>() ?? [],
      purchasePrice: (json['purchase_price'] as num?)?.toDouble() ?? 0.0,
      retailPrice: (json['retail_price'] as num?)?.toDouble() ?? 0.0,
      stock: json['stock'] ?? 0,
      soldCount: json['sold_count'] ?? 0,
      status: json['status'] ?? 'active',
      createdAt: DateTime.parse(json['created']),
      updatedAt: DateTime.parse(json['updated']),
      priceTiers: (json['expand']?['price_tiers'] as List<dynamic>?)
              ?.map((tier) => PriceTier.fromJson(tier))
              .toList() ??
          [],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'leader_id': leaderId,
      'source_b2b_product_id': sourceB2BProductId,
      'title': title,
      'description': description,
      'images': images,
      'purchase_price': purchasePrice,
      'retail_price': retailPrice,
      'stock': stock,
      'sold_count': soldCount,
      'status': status,
    };
  }

  ShopProduct copyWith({
    String? id,
    String? leaderId,
    String? sourceB2BProductId,
    String? title,
    String? description,
    List<String>? images,
    double? purchasePrice,
    double? retailPrice,
    int? stock,
    int? soldCount,
    String? status,
    DateTime? createdAt,
    DateTime? updatedAt,
    List<PriceTier>? priceTiers,
  }) {
    return ShopProduct(
      id: id ?? this.id,
      leaderId: leaderId ?? this.leaderId,
      sourceB2BProductId: sourceB2BProductId ?? this.sourceB2BProductId,
      title: title ?? this.title,
      description: description ?? this.description,
      images: images ?? this.images,
      purchasePrice: purchasePrice ?? this.purchasePrice,
      retailPrice: retailPrice ?? this.retailPrice,
      stock: stock ?? this.stock,
      soldCount: soldCount ?? this.soldCount,
      status: status ?? this.status,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      priceTiers: priceTiers ?? this.priceTiers,
    );
  }

  double get profit => retailPrice - purchasePrice;
  double get profitRate =>
      purchasePrice > 0 ? (profit / purchasePrice) * 100 : 0;
  int get availableStock => stock - soldCount;
  bool get isAvailable => status == 'active' && availableStock > 0;
  bool get isSoldOut => availableStock <= 0;
  bool get isPaused => status == 'paused';
  bool get isArchived => status == 'archived';
}
