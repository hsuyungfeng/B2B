class SalesData {
  final DateTime date;
  final double revenue;
  final double profit;
  final int orderCount;
  final int productCount;

  SalesData({
    required this.date,
    required this.revenue,
    required this.profit,
    required this.orderCount,
    required this.productCount,
  });

  factory SalesData.fromJson(Map<String, dynamic> json) {
    return SalesData(
      date: DateTime.parse(json['date']),
      revenue: (json['revenue'] as num).toDouble(),
      profit: (json['profit'] as num).toDouble(),
      orderCount: json['order_count'] ?? 0,
      productCount: json['product_count'] ?? 0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'date': date.toIso8601String(),
      'revenue': revenue,
      'profit': profit,
      'order_count': orderCount,
      'product_count': productCount,
    };
  }
}

class ProductPerformance {
  final String productId;
  final String productTitle;
  final int soldCount;
  final double revenue;
  final double profit;
  final double profitRate;

  ProductPerformance({
    required this.productId,
    required this.productTitle,
    required this.soldCount,
    required this.revenue,
    required this.profit,
    required this.profitRate,
  });

  factory ProductPerformance.fromJson(Map<String, dynamic> json) {
    return ProductPerformance(
      productId: json['product_id'] ?? '',
      productTitle: json['product_title'] ?? '',
      soldCount: json['sold_count'] ?? 0,
      revenue: (json['revenue'] as num).toDouble(),
      profit: (json['profit'] as num).toDouble(),
      profitRate: (json['profit_rate'] as num).toDouble(),
    );
  }
}

class GroupPerformance {
  final String groupId;
  final String groupName;
  final int memberCount;
  final int orderCount;
  final double revenue;
  final double profit;

  GroupPerformance({
    required this.groupId,
    required this.groupName,
    required this.memberCount,
    required this.orderCount,
    required this.revenue,
    required this.profit,
  });

  factory GroupPerformance.fromJson(Map<String, dynamic> json) {
    return GroupPerformance(
      groupId: json['group_id'] ?? '',
      groupName: json['group_name'] ?? '',
      memberCount: json['member_count'] ?? 0,
      orderCount: json['order_count'] ?? 0,
      revenue: (json['revenue'] as num).toDouble(),
      profit: (json['profit'] as num).toDouble(),
    );
  }
}

class TimeRange {
  final DateTime startDate;
  final DateTime endDate;
  final String label;

  TimeRange({
    required this.startDate,
    required this.endDate,
    required this.label,
  });

  static TimeRange get today {
    final now = DateTime.now();
    return TimeRange(
      startDate: DateTime(now.year, now.month, now.day),
      endDate: now,
      label: '今日',
    );
  }

  static TimeRange get thisWeek {
    final now = DateTime.now();
    final startOfWeek = now.subtract(Duration(days: now.weekday - 1));
    return TimeRange(
      startDate: DateTime(startOfWeek.year, startOfWeek.month, startOfWeek.day),
      endDate: now,
      label: '本週',
    );
  }

  static TimeRange get thisMonth {
    final now = DateTime.now();
    return TimeRange(
      startDate: DateTime(now.year, now.month, 1),
      endDate: now,
      label: '本月',
    );
  }

  static TimeRange get thisQuarter {
    final now = DateTime.now();
    final quarterStartMonth = ((now.month - 1) ~/ 3) * 3 + 1;
    return TimeRange(
      startDate: DateTime(now.year, quarterStartMonth, 1),
      endDate: now,
      label: '本季',
    );
  }

  static TimeRange get thisYear {
    final now = DateTime.now();
    return TimeRange(
      startDate: DateTime(now.year, 1, 1),
      endDate: now,
      label: '今年',
    );
  }

  static TimeRange get last30Days {
    final now = DateTime.now();
    return TimeRange(
      startDate: now.subtract(const Duration(days: 30)),
      endDate: now,
      label: '最近30天',
    );
  }

  static TimeRange get last90Days {
    final now = DateTime.now();
    return TimeRange(
      startDate: now.subtract(const Duration(days: 90)),
      endDate: now,
      label: '最近90天',
    );
  }

  static List<TimeRange> get allRanges => [
        today,
        thisWeek,
        thisMonth,
        thisQuarter,
        thisYear,
        last30Days,
        last90Days,
      ];
}
