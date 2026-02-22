import 'package:pocketbase/pocketbase.dart';

import 'pb_service.dart';

/// 購物金類型枚舉
enum BonusType {
  refund('refund', '差價退回'),
  payment('payment', '消費折抵'),
  withdraw('withdraw', '提現'),
  adjust('adjust', '調整'),
  fee('fee', '手續費'),
  other('other', '其他');

  final String value;
  final String displayName;

  const BonusType(this.value, this.displayName);

  static BonusType fromString(String value) {
    for (var type in BonusType.values) {
      if (type.value == value) return type;
    }
    return BonusType.other;
  }
}

/// 購物金記錄模型
class BonusLog {
  final String id;
  final String userId;
  final String userType; // 'supplier', 'leader', 'consumer'
  final double amount;
  final BonusType type;
  final String? orderId;
  final String? orderType; // 'b2b' or 'b2c'
  final String? description;
  final DateTime createdAt;
  final double balanceAfter; // 交易後餘額

  BonusLog({
    required this.id,
    required this.userId,
    required this.userType,
    required this.amount,
    required this.type,
    this.orderId,
    this.orderType,
    this.description,
    required this.createdAt,
    required this.balanceAfter,
  });

  factory BonusLog.fromJson(Map<String, dynamic> json) {
    return BonusLog(
      id: json['id'],
      userId: json['user_id'],
      userType: json['user_type'],
      amount: (json['amount'] as num).toDouble(),
      type: BonusType.fromString(json['type']),
      orderId: json['order_id'],
      orderType: json['order_type'],
      description: json['description'],
      createdAt: DateTime.parse(json['created']),
      balanceAfter: (json['balance_after'] as num).toDouble(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'user_id': userId,
      'user_type': userType,
      'amount': amount,
      'type': type.value,
      'order_id': orderId,
      'order_type': orderType,
      'description': description,
      'created': createdAt.toIso8601String(),
      'balance_after': balanceAfter,
    };
  }

  /// 是否為正數金額 (收入)
  bool get isPositive => amount > 0;

  /// 是否為負數金額 (支出)
  bool get isNegative => amount < 0;

  /// 獲取類型顯示文字
  String get typeText {
    switch (type) {
      case BonusType.refund:
        return '差價退回';
      case BonusType.payment:
        return '消費折抵';
      case BonusType.withdraw:
        return '提現';
      case BonusType.adjust:
        return '調整';
      case BonusType.fee:
        return '手續費';
      case BonusType.other:
        return '其他';
    }
  }
}

/// 購物金統計
class BonusStats {
  final double currentBalance;
  final double totalIncome;
  final double totalExpense;
  final int transactionCount;
  final Map<BonusType, double> amountByType;

  BonusStats({
    required this.currentBalance,
    required this.totalIncome,
    required this.totalExpense,
    required this.transactionCount,
    required this.amountByType,
  });

  /// 計算淨變動
  double get netChange => totalIncome - totalExpense;
}

/// 購物金服務 - 處理購物金記錄
/// 根據簡化商業模式：平台只記錄，不處理實際金流
/// 購物金由廠商與團購主自行管理，平台僅提供記錄功能
class BonusService {
  final PbService pbService;

  BonusService(this.pbService);

  /// 創建購物金記錄
  Future<BonusLog> createBonusLog({
    required String userId,
    required String userType,
    required double amount,
    required BonusType type,
    String? orderId,
    String? orderType,
    String? description,
  }) async {
    // 計算交易後餘額 (簡化版本：從最新記錄計算)
    final currentBalance = await _getCurrentBalance(userId, userType);
    final newBalance = currentBalance + amount;

    final now = DateTime.now().toIso8601String();
    final record = await pbService.create('bonus_logs', {
      'user_id': userId,
      'user_type': userType,
      'amount': amount,
      'type': type.value,
      'order_id': orderId,
      'order_type': orderType,
      'description': description,
      'balance_after': newBalance,
      'created': now,
      'updated': now,
    });

    return BonusLog.fromJson(record.toJson());
  }

  /// 獲取用戶當前購物金餘額
  Future<double> getCurrentBalance(String userId, String userType) async {
    return await _getCurrentBalance(userId, userType);
  }

  /// 獲取用戶購物金記錄
  Future<List<BonusLog>> getBonusLogs({
    required String userId,
    String? userType,
    int limit = 50,
    int page = 1,
    DateTime? startDate,
    DateTime? endDate,
  }) async {
    String filter = 'user_id = "$userId"';
    if (userType != null) {
      filter += ' && user_type = "$userType"';
    }
    if (startDate != null) {
      filter += ' && created >= "${startDate.toIso8601String()}"';
    }
    if (endDate != null) {
      filter += ' && created <= "${endDate.toIso8601String()}"';
    }

    final records = await pbService.getList(
      'bonus_logs',
      filter: filter,
      sort: '-created',
      page: page,
    );

    return records.map((record) => BonusLog.fromJson(record.toJson())).toList();
  }

  /// 獲取購物金統計
  Future<BonusStats> getBonusStats({
    required String userId,
    String? userType,
    DateTime? startDate,
    DateTime? endDate,
  }) async {
    String filter = 'user_id = "$userId"';
    if (userType != null) {
      filter += ' && user_type = "$userType"';
    }
    if (startDate != null) {
      filter += ' && created >= "${startDate.toIso8601String()}"';
    }
    if (endDate != null) {
      filter += ' && created <= "${endDate.toIso8601String()}"';
    }

    final records =
        await pbService.getList('bonus_logs', filter: filter, sort: 'created');

    double totalIncome = 0;
    double totalExpense = 0;
    final amountByType = <BonusType, double>{};

    for (final record in records) {
      final bonus = BonusLog.fromJson(record.toJson());
      final amount = bonus.amount;

      // 按類型累計
      amountByType[bonus.type] = (amountByType[bonus.type] ?? 0) + amount;

      // 累計收入/支出
      if (amount > 0) {
        totalIncome += amount;
      } else {
        totalExpense += amount.abs();
      }
    }

    final currentBalance = await _getCurrentBalance(userId, userType ?? '');

    return BonusStats(
      currentBalance: currentBalance,
      totalIncome: totalIncome,
      totalExpense: totalExpense,
      transactionCount: records.length,
      amountByType: amountByType,
    );
  }

  /// 記錄 B2B 結標差價退回 (團購主購物金)
  Future<BonusLog> recordB2BRefund({
    required String leaderId,
    required double refundAmount,
    required String orderId,
    required String productId,
  }) async {
    return createBonusLog(
      userId: leaderId,
      userType: 'leader',
      amount: refundAmount,
      type: BonusType.refund,
      orderId: orderId,
      orderType: 'b2b',
      description: 'B2B 結標差價退回 - 商品 $productId',
    );
  }

  /// 記錄 B2C 結標差價退回 (消費者購物金)
  Future<BonusLog> recordB2CRefund({
    required String consumerId,
    required double refundAmount,
    required String orderId,
    required String productId,
  }) async {
    return createBonusLog(
      userId: consumerId,
      userType: 'consumer',
      amount: refundAmount,
      type: BonusType.refund,
      orderId: orderId,
      orderType: 'b2c',
      description: 'B2C 結標差價退回 - 商品 $productId',
    );
  }

  /// 記錄購物金消費折抵
  Future<BonusLog> recordBonusPayment({
    required String userId,
    required String userType,
    required double amount,
    required String orderId,
    String? orderType,
  }) async {
    return createBonusLog(
      userId: userId,
      userType: userType,
      amount: -amount, // 負數表示支出
      type: BonusType.payment,
      orderId: orderId,
      orderType: orderType,
      description: '購物金消費折抵',
    );
  }

  /// 記錄平台手續費
  Future<BonusLog> recordPlatformFee({
    required String userId,
    required String userType,
    required double feeAmount,
    required String orderId,
    String? orderType,
    String? description,
  }) async {
    return createBonusLog(
      userId: userId,
      userType: userType,
      amount: -feeAmount, // 負數表示支出
      type: BonusType.fee,
      orderId: orderId,
      orderType: orderType,
      description: description ?? '平台服務費',
    );
  }

  /// 內部方法：獲取當前餘額
  Future<double> _getCurrentBalance(String userId, String userType) async {
    try {
      // 獲取最新的購物金記錄，從中取得最新餘額
      final records = await pbService.getList(
        'bonus_logs',
        filter: 'user_id = "$userId" && user_type = "$userType"',
        sort: '-created',
        page: 1,
      );

      if (records.isEmpty) {
        return 0.0; // 無記錄，餘額為0
      }

      final latest = BonusLog.fromJson(records.first.toJson());
      return latest.balanceAfter;
    } catch (e) {
      // 如果出錯，返回0
      return 0.0;
    }
  }
}
