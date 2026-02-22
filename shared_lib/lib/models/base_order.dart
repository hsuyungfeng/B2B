import 'package:pocketbase/pocketbase.dart';

abstract class BaseOrder {
  final String id;
  final String productId;
  final int quantity;
  final double tierPriceAtOrder;
  final double? finalPrice;
  final String status; // pending, confirmed, completed, cancelled
  final DateTime createdAt;
  final DateTime updatedAt;

  BaseOrder({
    required this.id,
    required this.productId,
    required this.quantity,
    required this.tierPriceAtOrder,
    this.finalPrice,
    required this.status,
    required this.createdAt,
    required this.updatedAt,
  });

  Map<String, dynamic> toJson();

  bool get isPending => status == 'pending';
  bool get isConfirmed => status == 'confirmed';
  bool get isCompleted => status == 'completed';
  bool get isCancelled => status == 'cancelled';

  double get totalAmount => (finalPrice ?? tierPriceAtOrder) * quantity;
  double get refundAmount {
    if (finalPrice == null || finalPrice! >= tierPriceAtOrder) return 0;
    return (tierPriceAtOrder - finalPrice!) * quantity;
  }

  static BaseOrder fromRecord(RecordModel record) {
    final collectionName = record.collectionName ?? '';

    if (collectionName.contains('b2b')) {
      return B2BOrder.fromRecord(record);
    } else if (collectionName.contains('b2c')) {
      return B2COrder.fromRecord(record);
    } else {
      return GenericOrder.fromRecord(record);
    }
  }
}

class B2BOrder extends BaseOrder {
  final String leaderId;
  final String? leaderName;

  B2BOrder({
    required super.id,
    required super.productId,
    required super.quantity,
    required super.tierPriceAtOrder,
    super.finalPrice,
    required super.status,
    required super.createdAt,
    required super.updatedAt,
    required this.leaderId,
    this.leaderName,
  });

  @override
  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'product_id': productId,
      'quantity': quantity,
      'tier_price_at_order': tierPriceAtOrder,
      'final_price': finalPrice,
      'status': status,
      'created': createdAt.toIso8601String(),
      'updated': updatedAt.toIso8601String(),
      'leader_id': leaderId,
      'leader_name': leaderName,
    };
  }

  factory B2BOrder.fromRecord(RecordModel record) {
    return B2BOrder(
      id: record.id,
      productId: record.getStringValue('product_id') ?? '',
      quantity: record.getIntValue('quantity') ?? 0,
      tierPriceAtOrder: record.getDoubleValue('tier_price_at_order') ?? 0,
      finalPrice: record.getDoubleValue('final_price'),
      status: record.getStringValue('status') ?? 'pending',
      createdAt: DateTime.parse(
          record.getStringValue('created') ?? DateTime.now().toIso8601String()),
      updatedAt: DateTime.parse(
          record.getStringValue('updated') ?? DateTime.now().toIso8601String()),
      leaderId: record.getStringValue('leader_id') ?? '',
      leaderName: record.getStringValue('leader_name'),
    );
  }
}

class B2COrder extends BaseOrder {
  final String consumerId;
  final String pickupPointId;
  final String? qrCode;
  final String? consumerName;
  final String? pickupPointName;

  B2COrder({
    required super.id,
    required super.productId,
    required super.quantity,
    required super.tierPriceAtOrder,
    super.finalPrice,
    required super.status,
    required super.createdAt,
    required super.updatedAt,
    required this.consumerId,
    required this.pickupPointId,
    this.qrCode,
    this.consumerName,
    this.pickupPointName,
  });

  @override
  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'product_id': productId,
      'quantity': quantity,
      'tier_price_at_order': tierPriceAtOrder,
      'final_price': finalPrice,
      'status': status,
      'created': createdAt.toIso8601String(),
      'updated': updatedAt.toIso8601String(),
      'consumer_id': consumerId,
      'pickup_point_id': pickupPointId,
      'qr_code': qrCode,
      'consumer_name': consumerName,
      'pickup_point_name': pickupPointName,
    };
  }

  factory B2COrder.fromRecord(RecordModel record) {
    return B2COrder(
      id: record.id,
      productId: record.getStringValue('product_id') ?? '',
      quantity: record.getIntValue('quantity') ?? 0,
      tierPriceAtOrder: record.getDoubleValue('tier_price_at_order') ?? 0,
      finalPrice: record.getDoubleValue('final_price'),
      status: record.getStringValue('status') ?? 'pending',
      createdAt: DateTime.parse(
          record.getStringValue('created') ?? DateTime.now().toIso8601String()),
      updatedAt: DateTime.parse(
          record.getStringValue('updated') ?? DateTime.now().toIso8601String()),
      consumerId: record.getStringValue('consumer_id') ?? '',
      pickupPointId: record.getStringValue('pickup_point_id') ?? '',
      qrCode: record.getStringValue('qr_code'),
      consumerName: record.getStringValue('consumer_name'),
      pickupPointName: record.getStringValue('pickup_point_name'),
    );
  }
}

class GenericOrder extends BaseOrder {
  GenericOrder({
    required super.id,
    required super.productId,
    required super.quantity,
    required super.tierPriceAtOrder,
    super.finalPrice,
    required super.status,
    required super.createdAt,
    required super.updatedAt,
  });

  @override
  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'product_id': productId,
      'quantity': quantity,
      'tier_price_at_order': tierPriceAtOrder,
      'final_price': finalPrice,
      'status': status,
      'created': createdAt.toIso8601String(),
      'updated': updatedAt.toIso8601String(),
    };
  }

  factory GenericOrder.fromRecord(RecordModel record) {
    return GenericOrder(
      id: record.id,
      productId: record.getStringValue('product_id') ?? '',
      quantity: record.getIntValue('quantity') ?? 0,
      tierPriceAtOrder: record.getDoubleValue('tier_price_at_order') ?? 0,
      finalPrice: record.getDoubleValue('final_price'),
      status: record.getStringValue('status') ?? 'pending',
      createdAt: DateTime.parse(
          record.getStringValue('created') ?? DateTime.now().toIso8601String()),
      updatedAt: DateTime.parse(
          record.getStringValue('updated') ?? DateTime.now().toIso8601String()),
    );
  }
}
