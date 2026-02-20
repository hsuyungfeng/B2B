// supplier_app/test/mocks/mock_auth_service.dart
import 'package:mocktail/mocktail.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:shared_lib/shared_lib.dart';

class MockRecordModel extends Mock implements RecordModel {
  MockRecordModel() {
    // Setup default behavior for the mock record
    when(() => id).thenReturn('mock-supplier-123');
    when(() => collectionName).thenReturn('suppliers_auth');
    when(() => toJson()).thenAnswer((_) {
      final map = {
        'id': 'mock-supplier-123',
        'email': 'test@example.com',
        'name': '測試供應商',
        'phone': '0912345678',
        'company_name': '測試供應商',
        'avatar': '',
        'created': '2024-01-01T10:00:00.000Z',
        'updated': '2024-01-01T10:00:00.000Z',
      };
      print('MockRecordModel.toJson() => $map');
      return map;
    });
    // Mock get method to access field values
    when(() => get(any())).thenAnswer((invocation) {
      final field = invocation.positionalArguments[0] as String;
      final json = toJson();
      return json[field];
    });
    // Mock getStringValue for field access
    when(() => getStringValue(any())).thenAnswer((invocation) {
      final field = invocation.positionalArguments[0] as String;
      final json = toJson();
      print('MockRecordModel.getStringValue($field) json keys: ${json.keys}');
      final value = json[field]?.toString() ?? '';
      print('MockRecordModel.getStringValue($field) => $value');
      return value;
    });
    // Mock other getters with default values
    when(() => getIntValue(any())).thenReturn(0);
    when(() => getDoubleValue(any())).thenReturn(0.0);
    when(() => getBoolValue(any())).thenReturn(false);
    when(() => getListValue<String>(any())).thenReturn([]);
  }
}

class MockAuthService extends Mock implements AuthService {
  final MockRecordModel _mockRecord;

  MockAuthService() : _mockRecord = MockRecordModel() {
    // Setup default behavior for the mock record
    when(() => _mockRecord.id).thenReturn('mock-supplier-123');
    when(() => _mockRecord.collectionName).thenReturn('suppliers_auth');
    when(() => _mockRecord.toJson()).thenReturn({
      'id': 'mock-supplier-123',
      'email': 'test@example.com',
      'name': '測試供應商',
      'phone': '0912345678',
      'company_name': '測試供應商',
      'avatar': '',
    });
  }

  @override
  bool get isAuthenticated => true;

  @override
  RecordModel? get currentUser => _mockRecord;

  @override
  String get authCollection => 'suppliers_auth';

  @override
  Future<RecordModel> loginWithPassword(String email, String password) async {
    // Update email in toJson to match the provided email
    when(() => _mockRecord.toJson()).thenAnswer((_) {
      final map = {
        'id': 'mock-supplier-123',
        'email': email,
        'name': '測試供應商',
        'phone': '0912345678',
        'company_name': '測試供應商',
        'avatar': '',
        'created': '2024-01-01T10:00:00.000Z',
        'updated': '2024-01-01T10:00:00.000Z',
      };
      print('MockAuthService.loginWithPassword.toJson() => $map');
      return map;
    });
    return _mockRecord;
  }

  @override
  Future<void> logout() async {
    // No-op for mock
  }

  @override
  Future<bool> restoreAuth() async {
    return false;
  }
}
