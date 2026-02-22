import 'dart:convert';

import 'package:crypto/crypto.dart';
import 'package:pocketbase/pocketbase.dart';

import '../models/base_order.dart';
import 'pb_service.dart';

/// 支付方式枚舉
enum PaymentMethod {
  cash('cash', '現金'),
  transfer('transfer', '轉帳'),
  ecpay('ecpay', '綠界支付'),
  linepay('linepay', 'LINE Pay'),
  applepay('applepay', 'Apple Pay'),
  googlepay('googlepay', 'Google Pay'),
  creditCard('credit_card', '信用卡'),
  other('other', '其他');

  final String value;
  final String displayName;

  const PaymentMethod(this.value, this.displayName);

  static PaymentMethod fromString(String value) {
    for (var method in PaymentMethod.values) {
      if (method.value == value) return method;
    }
    return PaymentMethod.other;
  }
}

/// 支付狀態枚舉
enum PaymentStatus {
  pending('pending', '待支付'),
  paid('paid', '已支付'),
  failed('failed', '支付失敗'),
  refunded('refunded', '已退款'),
  cancelled('cancelled', '已取消');

  final String value;
  final String displayName;

  const PaymentStatus(this.value, this.displayName);

  static PaymentStatus fromString(String value) {
    for (var status in PaymentStatus.values) {
      if (status.value == value) return status;
    }
    return PaymentStatus.pending;
  }
}

/// 支付記錄模型
class PaymentRecord {
  final String id;
  final String orderId;
  final String orderType; // 'b2b' or 'b2c'
  final String userId;
  final String userType; // 'supplier', 'leader', 'consumer'
  final double amount;
  final PaymentMethod paymentMethod;
  final PaymentStatus status;
  final DateTime? paidAt;
  final String? transactionId;
  final String? notes;
  final DateTime created;
  final DateTime updated;

  PaymentRecord({
    required this.id,
    required this.orderId,
    required this.orderType,
    required this.userId,
    required this.userType,
    required this.amount,
    required this.paymentMethod,
    required this.status,
    this.paidAt,
    this.transactionId,
    this.notes,
    required this.created,
    required this.updated,
  });

  factory PaymentRecord.fromJson(Map<String, dynamic> json) {
    return PaymentRecord(
      id: json['id'],
      orderId: json['order_id'],
      orderType: json['order_type'],
      userId: json['user_id'],
      userType: json['user_type'],
      amount: (json['amount'] as num).toDouble(),
      paymentMethod: PaymentMethod.fromString(json['payment_method']),
      status: PaymentStatus.fromString(json['status']),
      paidAt: json['paid_at'] != null ? DateTime.parse(json['paid_at']) : null,
      transactionId: json['transaction_id'],
      notes: json['notes'],
      created: DateTime.parse(json['created']),
      updated: DateTime.parse(json['updated']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'order_id': orderId,
      'order_type': orderType,
      'user_id': userId,
      'user_type': userType,
      'amount': amount,
      'payment_method': paymentMethod.value,
      'status': status.value,
      'paid_at': paidAt?.toIso8601String(),
      'transaction_id': transactionId,
      'notes': notes,
      'created': created.toIso8601String(),
      'updated': updated.toIso8601String(),
    };
  }
}

/// 支付服務 - 處理支付記錄與狀態管理
class PaymentService {
  final PbService pbService;

  PaymentService(this.pbService);

  /// 建立支付記錄
  Future<PaymentRecord> createPaymentRecord({
    required String orderId,
    required String orderType,
    required String userId,
    required String userType,
    required double amount,
    required PaymentMethod paymentMethod,
    String? transactionId,
    String? notes,
  }) async {
    final now = DateTime.now().toIso8601String();
    final record = await pbService.create('payment_records', {
      'order_id': orderId,
      'order_type': orderType,
      'user_id': userId,
      'user_type': userType,
      'amount': amount,
      'payment_method': paymentMethod.value,
      'status': PaymentStatus.pending.value,
      'transaction_id': transactionId,
      'notes': notes,
      'created': now,
      'updated': now,
    });

    return PaymentRecord.fromJson(record.toJson());
  }

  /// 更新支付狀態
  Future<PaymentRecord> updatePaymentStatus({
    required String paymentId,
    required PaymentStatus status,
    String? transactionId,
    String? notes,
  }) async {
    final updates = <String, dynamic>{
      'status': status.value,
      'updated': DateTime.now().toIso8601String(),
    };

    if (transactionId != null) {
      updates['transaction_id'] = transactionId;
    }

    if (notes != null) {
      updates['notes'] = notes;
    }

    // 如果狀態為已支付，記錄支付時間
    if (status == PaymentStatus.paid) {
      updates['paid_at'] = DateTime.now().toIso8601String();
    }

    final record =
        await pbService.update('payment_records', paymentId, updates);
    return PaymentRecord.fromJson(record.toJson());
  }

  /// 獲取訂單的支付記錄
  Future<List<PaymentRecord>> getPaymentsForOrder({
    required String orderId,
    String? orderType,
  }) async {
    String filter = 'order_id = "$orderId"';
    if (orderType != null) {
      filter += ' && order_type = "$orderType"';
    }

    final records = await pbService.getList('payment_records', filter: filter);
    return records
        .map((record) => PaymentRecord.fromJson(record.toJson()))
        .toList();
  }

  /// 獲取用戶的支付記錄
  Future<List<PaymentRecord>> getPaymentsForUser({
    required String userId,
    String? userType,
    int limit = 50,
    int page = 1,
  }) async {
    String filter = 'user_id = "$userId"';
    if (userType != null) {
      filter += ' && user_type = "$userType"';
    }

    final records = await pbService.getList(
      'payment_records',
      filter: filter,
      sort: '-created',
      page: page,
    );

    return records
        .map((record) => PaymentRecord.fromJson(record.toJson()))
        .toList();
  }

  /// 檢查訂單是否已支付
  Future<bool> isOrderPaid(String orderId) async {
    final payments = await getPaymentsForOrder(orderId: orderId);
    return payments.any((payment) => payment.status == PaymentStatus.paid);
  }

  /// 獲取支付統計
  Future<Map<String, dynamic>> getPaymentStats({
    required String userId,
    String? userType,
    DateTime? startDate,
    DateTime? endDate,
  }) async {
    String filter = 'user_id = "$userId" && status = "paid"';
    if (userType != null) {
      filter += ' && user_type = "$userType"';
    }
    if (startDate != null) {
      filter += ' && created >= "${startDate.toIso8601String()}"';
    }
    if (endDate != null) {
      filter += ' && created <= "${endDate.toIso8601String()}"';
    }

    final records = await pbService.getList('payment_records', filter: filter);

    double totalAmount = 0;
    int paymentCount = 0;
    final methodCounts = <String, int>{};

    for (final record in records) {
      final payment = PaymentRecord.fromJson(record.toJson());
      totalAmount += payment.amount;
      paymentCount += 1;

      final method = payment.paymentMethod.value;
      methodCounts[method] = (methodCounts[method] ?? 0) + 1;
    }

    return {
      'total_amount': totalAmount,
      'payment_count': paymentCount,
      'average_amount': paymentCount > 0 ? totalAmount / paymentCount : 0,
      'method_counts': methodCounts,
    };
  }
}

/// 綠界支付配置類
class ECPayConfig {
  static const String merchantId = '2000132';
  static const String hashKey = '5294y06JbISpM5x9';
  static const String hashIV = 'v77hoKGq4kWxNNIS';
  static const String testUrl =
      'https://payment-stage.ecpay.com.tw/Cashier/AioCheckOut/V5';
  static const String prodUrl =
      'https://payment.ecpay.com.tw/Cashier/AioCheckOut/V5';

  static bool get isTestMode => true;
  static String get baseUrl => isTestMode ? testUrl : prodUrl;
}

/// ECPay 整合服務 (可選)
class ECPayService {
  /// 生成檢查碼
  static String generateCheckMacValue(Map<String, String> params) {
    final sortedParams = params.entries.toList()
      ..sort((a, b) => a.key.compareTo(b.key));

    final rawString = sortedParams.map((e) => '${e.key}=${e.value}').join('&');

    final hashString =
        'HashKey=${ECPayConfig.hashKey}&$rawString&HashIV=${ECPayConfig.hashIV}';

    return md5.convert(utf8.encode(hashString)).toString().toUpperCase();
  }

  /// 建立綠界支付參數
  static Map<String, String> createPaymentParams({
    required String orderId,
    required int amount,
    required String productName,
    required String returnUrl,
    required String clientBackUrl,
  }) {
    final params = <String, String>{
      'MerchantID': ECPayConfig.merchantId,
      'MerchantTradeNo': orderId,
      'MerchantTradeDate': DateTime.now().toIso8601String().split('T')[0] +
          ' ' +
          DateTime.now().toIso8601String().split('T')[1].substring(0, 8),
      'PaymentType': 'aio',
      'TotalAmount': amount.toString(),
      'TradeDesc': '統購雲平台訂單',
      'ItemName': productName,
      'ReturnURL': returnUrl,
      'ClientBackURL': clientBackUrl,
      'PaymentInfoURL': '',
      'OrderResultURL': '',
      'InvoiceMark': 'N',
    };

    params['CheckMacValue'] = generateCheckMacValue(params);
    return params;
  }

  /// 驗證檢查碼
  static bool verifyCheckMacValue(Map<String, String> params) {
    if (!params.containsKey('CheckMacValue')) return false;

    final receivedMac = params['CheckMacValue']!;
    final paramsCopy = Map<String, String>.from(params);
    paramsCopy.remove('CheckMacValue');

    final calculatedMac = generateCheckMacValue(paramsCopy);
    return receivedMac.toUpperCase() == calculatedMac.toUpperCase();
  }
}
