import 'package:pocketbase/pocketbase.dart';
import 'base_product.dart';

class B2BProduct extends BaseProduct {
  final String supplierId;
  final String? categoryId;
  final String? supplierName;

  B2BProduct({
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
    required this.supplierId,
    this.categoryId,
    this.supplierName,
  });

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
      'supplier_id': supplierId,
      'category_id': categoryId,
      'supplier_name': supplierName,
    };
  }

  factory B2BProduct.fromRecord(RecordModel record) {
    return B2BProduct(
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
      supplierId: record.getStringValue('supplier_id') ?? '',
      categoryId: record.getStringValue('category_id'),
      supplierName: record.getStringValue('supplier_name'),
    );
  }

  factory B2BProduct.fromJson(Map<String, dynamic> json) {
    return B2BProduct(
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
      supplierId: json['supplier_id'] as String,
      categoryId: json['category_id'] as String?,
      supplierName: json['supplier_name'] as String?,
    );
  }

  @override
  String toString() {
    return 'B2BProduct(id: $id, title: $title, supplierId: $supplierId, status: $status)';
  }
}
