import 'package:pocketbase/pocketbase.dart';
import 'b2b_product.dart';
import 'b2c_product.dart';

abstract class BaseProduct {
  final String id;
  final String title;
  final String? description;
  final List<String> images;
  final double basePrice;
  final int capacity;
  final int totalOrdered;
  final String status; // draft, active, closed, paused
  final DateTime timeStart;
  final DateTime timeEnd;

  BaseProduct({
    required this.id,
    required this.title,
    this.description,
    required this.images,
    required this.basePrice,
    required this.capacity,
    required this.totalOrdered,
    required this.status,
    required this.timeStart,
    required this.timeEnd,
  });

  Map<String, dynamic> toJson();

  bool get isActive => status == 'active';
  bool get isClosed => DateTime.now().isAfter(timeEnd);
  bool get isDraft => status == 'draft';
  bool get isPaused => status == 'paused';

  Duration get remainingTime => timeEnd.difference(DateTime.now());
  double get progressRate => capacity > 0 ? totalOrdered / capacity : 0;
  bool get isFullyOrdered => totalOrdered >= capacity;

  String get remainingTimeText {
    final remaining = remainingTime;
    if (remaining.isNegative) return '已結束';

    final days = remaining.inDays;
    final hours = remaining.inHours % 24;
    final minutes = remaining.inMinutes % 60;

    if (days > 0) return '剩餘 $days 天';
    if (hours > 0) return '剩餘 $hours 小時';
    return '剩餘 $minutes 分鐘';
  }

  static BaseProduct fromRecord(RecordModel record) {
    // 根據 collection 名稱決定建立哪種產品
    final collectionName = record.collectionName ?? '';

    if (collectionName.contains('b2b')) {
      return B2BProduct.fromRecord(record);
    } else if (collectionName.contains('b2c')) {
      return B2CProduct.fromRecord(record);
    } else {
      // 預設建立 B2C 產品
      return B2CProduct.fromRecord(record);
    }
  }
}
