import 'package:pocketbase/pocketbase.dart';

class PriceTier {
  final String id;
  final String productId;
  final int minQuantity;
  final double tierPrice;

  PriceTier({
    required this.id,
    required this.productId,
    required this.minQuantity,
    required this.tierPrice,
  });

  factory PriceTier.fromJson(Map<String, dynamic> json) {
    return PriceTier(
      id: json['id'] as String,
      productId: json['product_id'] as String,
      minQuantity: json['min_quantity'] as int,
      tierPrice: (json['tier_price'] as num).toDouble(),
    );
  }

  factory PriceTier.fromRecord(RecordModel record) {
    return PriceTier(
      id: record.id,
      productId: record.getStringValue('product_id') ?? '',
      minQuantity: record.getIntValue('min_quantity') ?? 0,
      tierPrice: record.getDoubleValue('tier_price') ?? 0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'product_id': productId,
      'min_quantity': minQuantity,
      'tier_price': tierPrice,
    };
  }

  @override
  String toString() {
    return 'PriceTier(id: $id, productId: $productId, minQuantity: $minQuantity, tierPrice: $tierPrice)';
  }
}
