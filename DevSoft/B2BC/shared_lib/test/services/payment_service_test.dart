import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:shared_lib/services/pb_service.dart';
import 'package:shared_lib/services/payment_service.dart';

// Mock classes
class MockRecordModel extends Mock implements RecordModel {
  MockRecordModel({
    String? id,
    Map<String, dynamic>? jsonData,
  }) {
    final data = jsonData ??
        {
          'id': id ?? 'payment-123',
          'order_id': 'order-123',
          'order_type': 'b2b',
          'user_id': 'test-user-123',
          'user_type': 'supplier',
          'amount': 1000.0,
          'payment_method': 'cash',
          'status': 'pending',
          'paid_at': null,
          'transaction_id': null,
          'notes': null,
          'created': '2026-02-16T10:00:00Z',
          'updated': '2026-02-16T10:00:00Z',
        };

    when(() => this.id).thenReturn(data['id'] as String);
    when(() => collectionName).thenReturn('payment_records');
    when(() => toJson()).thenReturn(data);
    when(() => getStringValue(any())).thenAnswer((invocation) {
      final field = invocation.positionalArguments[0] as String;
      return data[field]?.toString() ?? '';
    });
    when(() => getDoubleValue(any())).thenAnswer((invocation) {
      final field = invocation.positionalArguments[0] as String;
      return (data[field] as num).toDouble();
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
    when(() => getOne(any(), any())).thenAnswer((_) async => MockRecordModel());
    when(() => create(any(), any())).thenAnswer((invocation) async {
      final collection = invocation.positionalArguments[0] as String;
      final body = invocation.positionalArguments[1] as Map<String, dynamic>;
      return MockRecordModel(
        id: 'generated-${DateTime.now().millisecondsSinceEpoch}',
        jsonData: body
          ..['id'] = 'generated-${DateTime.now().millisecondsSinceEpoch}',
      );
    });
    when(() => update(any(), any(), any())).thenAnswer((invocation) async {
      final collection = invocation.positionalArguments[0] as String;
      final id = invocation.positionalArguments[1] as String;
      final body = invocation.positionalArguments[2] as Map<String, dynamic>;
      return MockRecordModel(
        id: id,
        jsonData: body..['id'] = id,
      );
    });
    when(() => delete(any(), any())).thenAnswer((_) async {});
  }
}

void main() {
  group('PaymentService', () {
    late MockPbService mockPbService;
    late PaymentService paymentService;

    setUp(() {
      mockPbService = MockPbService();
      paymentService = PaymentService(mockPbService);
    });

    test('創建支付記錄', () async {
      // Arrange
      final mockRecord = MockRecordModel();
      when(() => mockPbService.create('payment_records', any()))
          .thenAnswer((_) async => mockRecord);

      // Act
      final result = await paymentService.createPaymentRecord(
        orderId: 'order-123',
        orderType: 'b2b',
        userId: 'test-user-123',
        userType: 'supplier',
        amount: 1000.0,
        paymentMethod: PaymentMethod.cash,
      );

      // Assert
      expect(result.id, isNotNull);
      expect(result.orderId, 'order-123');
      expect(result.orderType, 'b2b');
      expect(result.userId, 'test-user-123');
      expect(result.userType, 'supplier');
      expect(result.amount, 1000.0);
      expect(result.paymentMethod, PaymentMethod.cash);
      expect(result.status, PaymentStatus.pending);

      // Verify interaction
      verify(() => mockPbService.create(
          'payment_records',
          any(
              that: isA<Map<String, dynamic>>()
                  .having((m) => m['order_id'], 'order_id', 'order-123')
                  .having((m) => m['order_type'], 'order_type', 'b2b')
                  .having((m) => m['user_id'], 'user_id', 'test-user-123')
                  .having((m) => m['user_type'], 'user_type', 'supplier')
                  .having((m) => m['amount'], 'amount', 1000.0)
                  .having((m) => m['payment_method'], 'payment_method', 'cash')
                  .having((m) => m['status'], 'status', 'pending')))).called(1);
    });

    test('更新支付狀態', () async {
      // Arrange
      final paymentId = 'payment-123';
      final mockRecord = MockRecordModel(id: paymentId);
      when(() => mockPbService.update('payment_records', paymentId, any()))
          .thenAnswer((_) async => mockRecord);

      // Act
      final result = await paymentService.updatePaymentStatus(
        paymentId: paymentId,
        status: PaymentStatus.paid,
        transactionId: 'txn-456',
        notes: '支付完成',
      );

      // Assert
      expect(result.id, paymentId);
      verify(() => mockPbService.update(
          'payment_records',
          paymentId,
          any(
              that: isA<Map<String, dynamic>>()
                  .having((m) => m['status'], 'status', 'paid')
                  .having(
                      (m) => m['transaction_id'], 'transaction_id', 'txn-456')
                  .having((m) => m['notes'], 'notes', '支付完成')))).called(1);
    });

    test('獲取訂單的支付記錄', () async {
      // Arrange
      final mockRecords = [
        MockRecordModel(id: 'payment-1'),
        MockRecordModel(id: 'payment-2'),
      ];
      when(() => mockPbService.getList('payment_records',
          filter: any(named: 'filter'))).thenAnswer((_) async => mockRecords);

      // Act
      final results =
          await paymentService.getPaymentsForOrder(orderId: 'order-123');

      // Assert
      expect(results, hasLength(2));
      expect(results[0].id, 'payment-1');
      expect(results[1].id, 'payment-2');
      verify(() => mockPbService.getList('payment_records',
          filter: 'order_id = "order-123"')).called(1);
    });

    test('檢查訂單是否已支付', () async {
      // Arrange - 模擬有已支付記錄
      final paidRecord = MockRecordModel(id: 'payment-1');
      when(() => paidRecord.toJson()).thenReturn({
        'id': 'payment-1',
        'order_id': 'order-123',
        'order_type': 'b2b',
        'user_id': 'test-user-123',
        'user_type': 'supplier',
        'amount': 1000.0,
        'payment_method': 'cash',
        'status': 'paid', // 已支付
        'paid_at': '2026-02-16T10:00:00Z',
        'transaction_id': null,
        'notes': null,
        'created': '2026-02-16T10:00:00Z',
        'updated': '2026-02-16T10:00:00Z',
      });
      final pendingRecord = MockRecordModel(id: 'payment-2');
      when(() => pendingRecord.toJson()).thenReturn({
        'id': 'payment-2',
        'order_id': 'order-123',
        'order_type': 'b2b',
        'user_id': 'test-user-123',
        'user_type': 'supplier',
        'amount': 500.0,
        'payment_method': 'transfer',
        'status': 'pending', // 待支付
        'paid_at': null,
        'transaction_id': null,
        'notes': null,
        'created': '2026-02-16T10:00:00Z',
        'updated': '2026-02-16T10:00:00Z',
      });

      when(() => mockPbService.getList('payment_records',
              filter: any(named: 'filter')))
          .thenAnswer((_) async => [paidRecord, pendingRecord]);

      // Act
      final isPaid = await paymentService.isOrderPaid('order-123');

      // Assert
      expect(isPaid, isTrue); // 至少有一個已支付記錄
    });

    test('獲取支付統計', () async {
      // Arrange
      final mockRecords = [
        MockRecordModel(id: 'payment-1'),
        MockRecordModel(id: 'payment-2'),
      ];
      when(() => mockPbService.getList('payment_records',
          filter: any(named: 'filter'))).thenAnswer((_) async => mockRecords);

      // Act
      final stats = await paymentService.getPaymentStats(
        userId: 'test-user-123',
        userType: 'supplier',
      );

      // Assert
      expect(stats, isA<Map<String, dynamic>>());
      expect(stats['total_amount'], greaterThanOrEqualTo(0));
      expect(stats['payment_count'], equals(2));
      verify(() => mockPbService.getList('payment_records',
              filter:
                  'user_id = "test-user-123" && status = "paid" && user_type = "supplier"'))
          .called(1);
    });
  });
}
