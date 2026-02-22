import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:shared_lib/services/pb_service.dart';
import 'package:shared_lib/services/bonus_service.dart';

// Mock classes (reuse similar patterns from payment test)
class MockRecordModel extends Mock implements RecordModel {
  final Map<String, dynamic> jsonData;

  MockRecordModel(this.jsonData) {
    when(() => id).thenReturn(jsonData['id'] as String);
    when(() => collectionName).thenReturn('bonus_logs');
    when(() => toJson()).thenReturn(jsonData);
    when(() => getStringValue(any())).thenAnswer((invocation) {
      final field = invocation.positionalArguments[0] as String;
      return jsonData[field]?.toString() ?? '';
    });
    when(() => getDoubleValue(any())).thenAnswer((invocation) {
      final field = invocation.positionalArguments[0] as String;
      return (jsonData[field] as num).toDouble();
    });
    when(() => getBoolValue(any())).thenReturn(false);
    when(() => getListValue<String>(any())).thenReturn([]);
  }
}

class MockPbService extends Mock implements PbService {
  MockPbService() {
    // Default stubs for required methods
    when(() => getList(any(),
        filter: any(named: 'filter'),
        sort: any(named: 'sort'),
        page: any(named: 'page'))).thenAnswer((_) async => []);
    when(() => getOne(any(), any()))
        .thenAnswer((_) async => MockRecordModel({'id': 'default'}));
    when(() => create(any(), any())).thenAnswer((invocation) async {
      final collection = invocation.positionalArguments[0] as String;
      final body = invocation.positionalArguments[1] as Map<String, dynamic>;
      // Add generated ID and timestamp if not present
      final jsonData = Map<String, dynamic>.from(body);
      jsonData['id'] = jsonData['id'] ??
          'generated-${DateTime.now().millisecondsSinceEpoch}';
      if (!jsonData.containsKey('created')) {
        jsonData['created'] = '2026-02-16T10:00:00Z';
        jsonData['updated'] = '2026-02-16T10:00:00Z';
      }
      return MockRecordModel(jsonData);
    });
    when(() => update(any(), any(), any())).thenAnswer((invocation) async {
      final collection = invocation.positionalArguments[0] as String;
      final id = invocation.positionalArguments[1] as String;
      final body = invocation.positionalArguments[2] as Map<String, dynamic>;
      final jsonData = Map<String, dynamic>.from(body);
      jsonData['id'] = id;
      return MockRecordModel(jsonData);
    });
    when(() => delete(any(), any())).thenAnswer((_) async {});
  }
}

void main() {
  group('BonusService', () {
    late MockPbService mockPbService;
    late BonusService bonusService;

    setUp(() {
      mockPbService = MockPbService();
      bonusService = BonusService(mockPbService);
    });

    test('創建購物金記錄', () async {
      // Arrange - MockPbService.create will create a MockRecordModel with the provided body

      // Act
      final result = await bonusService.createBonusLog(
        userId: 'test-user-123',
        userType: 'consumer',
        amount: 100.0,
        type: BonusType.refund,
        orderId: 'order-123',
        orderType: 'b2c',
        description: '差價退回',
      );

      // Assert
      expect(result.id, isNotNull);
      expect(result.userId, 'test-user-123');
      expect(result.userType, 'consumer');
      expect(result.amount, 100.0);
      expect(result.type, BonusType.refund);
      expect(result.orderId, 'order-123');
      expect(result.orderType, 'b2c');
      expect(result.description, '差價退回');

      // Verify interaction
      verify(() => mockPbService.create(
              'bonus_logs',
              any(
                  that: isA<Map<String, dynamic>>()
                      .having((m) => m['user_id'], 'user_id', 'test-user-123')
                      .having((m) => m['user_type'], 'user_type', 'consumer')
                      .having((m) => m['amount'], 'amount', 100.0)
                      .having((m) => m['type'], 'type', 'refund')
                      .having((m) => m['order_id'], 'order_id', 'order-123')
                      .having((m) => m['order_type'], 'order_type', 'b2c')
                      .having((m) => m['description'], 'description', '差價退回'))))
          .called(1);
    });

    test('記錄 B2C 結標差價退回', () async {
      // Act
      final result = await bonusService.recordB2CRefund(
        consumerId: 'consumer-123',
        refundAmount: 3000.0,
        orderId: 'order-456',
        productId: 'product-789',
      );

      // Assert
      expect(result.type, BonusType.refund);
      expect(result.amount, 3000.0);
      expect(result.userId, 'consumer-123');
      expect(result.userType, 'consumer');
      expect(result.orderId, 'order-456');
      expect(result.orderType, 'b2c');
      expect(result.description, contains('B2C 結標差價退回'));

      // Verify interaction
      verify(() => mockPbService.create(
          'bonus_logs',
          any(
              that: isA<Map<String, dynamic>>()
                  .having((m) => m['user_id'], 'user_id', 'consumer-123')
                  .having((m) => m['user_type'], 'user_type', 'consumer')
                  .having((m) => m['amount'], 'amount', 3000.0)
                  .having((m) => m['type'], 'type', 'refund')
                  .having((m) => m['order_id'], 'order_id', 'order-456')
                  .having((m) => m['order_type'], 'order_type', 'b2c')
                  .having((m) => m['description'], 'description',
                      contains('B2C 結標差價退回'))))).called(1);
    });

    test('記錄 B2B 結標差價退回', () async {
      // Act
      final result = await bonusService.recordB2BRefund(
        leaderId: 'leader-123',
        refundAmount: 1500.0,
        orderId: 'order-456',
        productId: 'product-789',
      );

      // Assert
      expect(result.type, BonusType.refund);
      expect(result.amount, 1500.0);
      expect(result.userId, 'leader-123');
      expect(result.userType, 'leader');
      expect(result.orderId, 'order-456');
      expect(result.orderType, 'b2b');
      expect(result.description, contains('B2B 結標差價退回'));

      // Verify interaction
      verify(() => mockPbService.create(
          'bonus_logs',
          any(
              that: isA<Map<String, dynamic>>()
                  .having((m) => m['user_id'], 'user_id', 'leader-123')
                  .having((m) => m['user_type'], 'user_type', 'leader')
                  .having((m) => m['amount'], 'amount', 1500.0)
                  .having((m) => m['type'], 'type', 'refund')
                  .having((m) => m['order_id'], 'order_id', 'order-456')
                  .having((m) => m['order_type'], 'order_type', 'b2b')
                  .having((m) => m['description'], 'description',
                      contains('B2B 結標差價退回'))))).called(1);
    });

    test('記錄購物金消費折抵', () async {
      // Act
      final result = await bonusService.recordBonusPayment(
        userId: 'consumer-123',
        userType: 'consumer',
        amount: 50.0,
        orderId: 'order-456',
        orderType: 'b2c',
      );

      // Assert
      expect(result.type, BonusType.payment);
      expect(result.amount, -50.0); // 負數表示支出
      expect(result.userId, 'consumer-123');
      expect(result.userType, 'consumer');
      expect(result.orderId, 'order-456');
      expect(result.orderType, 'b2c');

      // Verify interaction
      verify(() => mockPbService.create(
              'bonus_logs',
              any(
                  that: isA<Map<String, dynamic>>()
                      .having((m) => m['user_id'], 'user_id', 'consumer-123')
                      .having((m) => m['user_type'], 'user_type', 'consumer')
                      .having((m) => m['amount'], 'amount', -50.0)
                      .having((m) => m['type'], 'type', 'payment')
                      .having((m) => m['order_id'], 'order_id', 'order-456')
                      .having((m) => m['order_type'], 'order_type', 'b2c'))))
          .called(1);
    });

    test('記錄平台手續費', () async {
      // Act
      final result = await bonusService.recordPlatformFee(
        userId: 'supplier-123',
        userType: 'supplier',
        feeAmount: 100.0,
        orderId: 'order-456',
        orderType: 'b2b',
        description: '平台服務費',
      );

      // Assert
      expect(result.type, BonusType.fee);
      expect(result.amount, -100.0); // 負數表示支出
      expect(result.userId, 'supplier-123');
      expect(result.userType, 'supplier');
      expect(result.orderId, 'order-456');
      expect(result.orderType, 'b2b');
      expect(result.description, '平台服務費');

      // Verify interaction
      verify(() => mockPbService.create(
              'bonus_logs',
              any(
                  that: isA<Map<String, dynamic>>()
                      .having((m) => m['user_id'], 'user_id', 'supplier-123')
                      .having((m) => m['user_type'], 'user_type', 'supplier')
                      .having((m) => m['amount'], 'amount', -100.0)
                      .having((m) => m['type'], 'type', 'fee')
                      .having((m) => m['order_id'], 'order_id', 'order-456')
                      .having((m) => m['order_type'], 'order_type', 'b2b')
                      .having(
                          (m) => m['description'], 'description', '平台服務費'))))
          .called(1);
    });

    test('獲取用戶當前購物金餘額', () async {
      // Arrange - 模擬無記錄，返回0
      when(() => mockPbService.getList('bonus_logs',
          filter: 'user_id = "test-user-123" && user_type = "consumer"',
          sort: '-created',
          page: 1)).thenAnswer((_) async => []);

      // Act
      final balance =
          await bonusService.getCurrentBalance('test-user-123', 'consumer');

      // Assert
      expect(balance, 0.0);
    });

    test('獲取購物金記錄列表', () async {
      // Arrange
      final mockRecords = [
        MockRecordModel({
          'id': 'log-1',
          'user_id': 'test-user-123',
          'user_type': 'consumer',
          'amount': 100.0,
          'type': 'refund',
          'order_id': 'order-123',
          'order_type': 'b2c',
          'description': '差價退回',
          'balance_after': 100.0,
          'created': '2026-02-16T10:00:00Z',
          'updated': '2026-02-16T10:00:00Z',
        }),
        MockRecordModel({
          'id': 'log-2',
          'user_id': 'test-user-123',
          'user_type': 'consumer',
          'amount': -50.0,
          'type': 'payment',
          'order_id': 'order-456',
          'order_type': 'b2c',
          'description': '消費折抵',
          'balance_after': 50.0,
          'created': '2026-02-16T11:00:00Z',
          'updated': '2026-02-16T11:00:00Z',
        }),
      ];
      when(() => mockPbService.getList('bonus_logs',
          filter: any(named: 'filter'),
          sort: '-created',
          page: 1)).thenAnswer((_) async => mockRecords);

      // Act
      final logs = await bonusService.getBonusLogs(
        userId: 'test-user-123',
        userType: 'consumer',
        limit: 50,
        page: 1,
      );

      // Assert
      expect(logs, hasLength(2));
      expect(logs[0].id, 'log-1');
      expect(logs[1].id, 'log-2');
      expect(logs[0].amount, 100.0);
      expect(logs[1].amount, -50.0);
      verify(() => mockPbService.getList('bonus_logs',
          filter: 'user_id = "test-user-123" && user_type = "consumer"',
          sort: '-created',
          page: 1)).called(1);
    });

    test('獲取購物金統計', () async {
      // Arrange
      final mockRecords = [
        MockRecordModel({
          'id': 'log-1',
          'user_id': 'test-user-123',
          'user_type': 'consumer',
          'amount': 100.0,
          'type': 'refund',
          'order_id': 'order-123',
          'order_type': 'b2c',
          'description': '差價退回',
          'balance_after': 100.0,
          'created': '2026-02-16T10:00:00Z',
          'updated': '2026-02-16T10:00:00Z',
        }),
        MockRecordModel({
          'id': 'log-2',
          'user_id': 'test-user-123',
          'user_type': 'consumer',
          'amount': -50.0,
          'type': 'payment',
          'order_id': 'order-456',
          'order_type': 'b2c',
          'description': '消費折抵',
          'balance_after': 50.0,
          'created': '2026-02-16T11:00:00Z',
          'updated': '2026-02-16T11:00:00Z',
        }),
      ];
      when(() => mockPbService.getList('bonus_logs',
          filter: 'user_id = "test-user-123" && user_type = "consumer"',
          sort: 'created')).thenAnswer((_) async => mockRecords);
      when(() => mockPbService.getList('bonus_logs',
          filter: 'user_id = "test-user-123" && user_type = "consumer"',
          sort: '-created',
          page: 1)).thenAnswer((_) async => [mockRecords[1]]); // 最新記錄

      // Act
      final stats = await bonusService.getBonusStats(
        userId: 'test-user-123',
        userType: 'consumer',
      );

      // Assert
      expect(stats.currentBalance, 50.0); // 最新餘額
      expect(stats.totalIncome, 100.0);
      expect(stats.totalExpense, 50.0);
      expect(stats.transactionCount, 2);
      expect(stats.amountByType[BonusType.refund], 100.0);
      expect(stats.amountByType[BonusType.payment], -50.0);
    });
  });
}
