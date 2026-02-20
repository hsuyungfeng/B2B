import 'package:pocketbase/pocketbase.dart';
import 'base_product.dart';

class B2CProduct extends BaseProduct {
  final String leaderId;
  final String? sourceB2BProductId;
  final double retailPrice;
  final String? leaderName;
  final String? pickupPointId;

  B2CProduct({
    required super.id,
    required super.title,
    super.description,
    required super.images,
    required super.basePrice,
    required super.capacity,
    required super.totalOrdered,
    required super.status,
    required super.timeStart,
    required super.timeEnd,
    required this.leaderId,
    this.sourceB2BProductId,
    required this.retailPrice,
    this.leaderName,
    this.pickupPointId,
  });

  double get profitMargin => retailPrice - basePrice;
  double get profitRate => basePrice > 0 ? (profitMargin / basePrice) * 100 : 0;

  @override
  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'title': title,
      'description': description,
      'images': images,
      'base_price': basePrice,
      'capacity': capacity,
      'total_ordered': totalOrdered,
      'status': status,
      'time_start': timeStart.toIso8601String(),
      'time_end': timeEnd.toIso8601String(),
      'leader_id': leaderId,
      'source_b2b_product_id': sourceB2BProductId,
      'retail_price': retailPrice,
      'leader_name': leaderName,
      'pickup_point_id': pickupPointId,
    };
  }

  factory B2CProduct.fromRecord(RecordModel record) {
    return B2CProduct(
      id: record.id,
      title: record.getStringValue('title') ?? '',
      description: record.getStringValue('description'),
      images: (record.getListValue<String>('images') ?? []).cast<String>(),
      basePrice: record.getDoubleValue('base_price') ?? 0,
      capacity: record.getIntValue('capacity') ?? 0,
      totalOrdered: record.getIntValue('total_ordered') ?? 0,
      status: record.getStringValue('status') ?? 'draft',
      timeStart: DateTime.parse(record.getStringValue('time_start') ??
          DateTime.now().toIso8601String()),
      timeEnd: DateTime.parse(record.getStringValue('time_end') ??
          DateTime.now().toIso8601String()),
      leaderId: record.getStringValue('leader_id') ?? '',
      sourceB2BProductId: record.getStringValue('source_b2b_product_id'),
      retailPrice: record.getDoubleValue('retail_price') ?? 0,
      leaderName: record.getStringValue('leader_name'),
      pickupPointId: record.getStringValue('pickup_point_id'),
    );
  }

  factory B2CProduct.fromJson(Map<String, dynamic> json) {
    return B2CProduct(
      id: json['id'] as String,
      title: json['title'] as String,
      description: json['description'] as String?,
      images: (json['images'] as List<dynamic>).cast<String>(),
      basePrice: (json['base_price'] as num).toDouble(),
      capacity: json['capacity'] as int,
      totalOrdered: json['total_ordered'] as int,
      status: json['status'] as String,
      timeStart: DateTime.parse(json['time_start'] as String),
      timeEnd: DateTime.parse(json['time_end'] as String),
      leaderId: json['leader_id'] as String,
      sourceB2BProductId: json['source_b2b_product_id'] as String?,
      retailPrice: (json['retail_price'] as num).toDouble(),
      leaderName: json['leader_name'] as String?,
      pickupPointId: json['pickup_point_id'] as String?,
    );
  }

  @override
  String toString() {
    return 'B2CProduct(id: $id, title: $title, leaderId: $leaderId, retailPrice: $retailPrice, status: $status)';
  }
}
