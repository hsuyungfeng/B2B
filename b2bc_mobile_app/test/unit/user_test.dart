import 'package:flutter_test/flutter_test.dart';
import 'package:b2bc_mobile_app/core/models/user.dart';

void main() {
  group('UserRole', () {
    test('fromString should parse valid roles', () {
      expect(UserRole.fromString('super_admin'), UserRole.superAdmin);
      expect(UserRole.fromString('supplier'), UserRole.supplier);
      expect(UserRole.fromString('leader'), UserRole.leader);
      expect(UserRole.fromString('consumer'), UserRole.consumer);
    });

    test('fromString should throw ArgumentError for invalid role', () {
      expect(() => UserRole.fromString('invalid_role'), throwsArgumentError);
    });

    test('toString should return correct string value', () {
      expect(UserRole.superAdmin.toString(), 'super_admin');
      expect(UserRole.supplier.toString(), 'supplier');
      expect(UserRole.leader.toString(), 'leader');
      expect(UserRole.consumer.toString(), 'consumer');
    });
  });

  group('User', () {
    final testDate = DateTime(2024, 1, 1);

    test('should create user with required fields', () {
      final user = User(
        id: 'user-123',
        email: 'test@example.com',
        role: UserRole.consumer,
        createdAt: testDate,
        updatedAt: testDate,
      );

      expect(user.id, 'user-123');
      expect(user.email, 'test@example.com');
      expect(user.role, UserRole.consumer);
      expect(user.phone, isNull);
      expect(user.name, isNull);
      expect(user.avatar, isNull);
      expect(user.createdAt, testDate);
      expect(user.updatedAt, testDate);
    });

    test('should create user with optional fields', () {
      final user = User(
        id: 'user-456',
        email: 'john@example.com',
        phone: '0912345678',
        role: UserRole.supplier,
        name: 'John Doe',
        avatar: 'https://example.com/avatar.jpg',
        createdAt: testDate,
        updatedAt: testDate,
      );

      expect(user.id, 'user-456');
      expect(user.email, 'john@example.com');
      expect(user.phone, '0912345678');
      expect(user.role, UserRole.supplier);
      expect(user.name, 'John Doe');
      expect(user.avatar, 'https://example.com/avatar.jpg');
    });

    test('should have same properties for identical users', () {
      final user1 = User(
        id: 'user-123',
        email: 'test@example.com',
        role: UserRole.consumer,
        createdAt: testDate,
        updatedAt: testDate,
      );

      final user2 = User(
        id: 'user-123',
        email: 'test@example.com',
        role: UserRole.consumer,
        createdAt: testDate,
        updatedAt: testDate,
      );

      expect(user1.id, user2.id);
      expect(user1.email, user2.email);
      expect(user1.role, user2.role);
      expect(user1.createdAt, user2.createdAt);
      expect(user1.updatedAt, user2.updatedAt);
    });

    test('should have different properties for different users', () {
      final user1 = User(
        id: 'user-123',
        email: 'test@example.com',
        role: UserRole.consumer,
        createdAt: testDate,
        updatedAt: testDate,
      );

      final user3 = User(
        id: 'user-456',
        email: 'other@example.com',
        role: UserRole.consumer,
        createdAt: testDate,
        updatedAt: testDate,
      );

      expect(user1.id, isNot(user3.id));
      expect(user1.email, isNot(user3.email));
    });
  });

  group('User.fromJson', () {
    test('should parse JSON correctly', () {
      final json = {
        'id': 'user-123',
        'email': 'test@example.com',
        'phone': '0912345678',
        'role': 'consumer',
        'name': 'Test User',
        'avatar': 'https://example.com/avatar.jpg',
        'createdAt': '2024-01-01T00:00:00.000Z',
        'updatedAt': '2024-01-02T00:00:00.000Z',
      };

      final user = User.fromJson(json);

      expect(user.id, 'user-123');
      expect(user.email, 'test@example.com');
      expect(user.phone, '0912345678');
      expect(user.role, UserRole.consumer);
      expect(user.name, 'Test User');
      expect(user.avatar, 'https://example.com/avatar.jpg');
      expect(user.createdAt, DateTime.utc(2024, 1, 1));
      expect(user.updatedAt, DateTime.utc(2024, 1, 2));
    });

    test('should handle missing optional fields', () {
      final json = {
        'id': 'user-123',
        'email': 'test@example.com',
        'role': 'consumer',
        'createdAt': '2024-01-01T00:00:00.000Z',
        'updatedAt': '2024-01-01T00:00:00.000Z',
      };

      final user = User.fromJson(json);

      expect(user.id, 'user-123');
      expect(user.email, 'test@example.com');
      expect(user.role, UserRole.consumer);
      expect(user.phone, isNull);
      expect(user.name, isNull);
      expect(user.avatar, isNull);
    });
  });

  group('User.toJson', () {
    test('should convert to JSON correctly', () {
      final user = User(
        id: 'user-123',
        email: 'test@example.com',
        phone: '0912345678',
        role: UserRole.supplier,
        name: 'Test User',
        avatar: 'https://example.com/avatar.jpg',
        createdAt: DateTime.utc(2024, 1, 1),
        updatedAt: DateTime.utc(2024, 1, 2),
      );

      final json = user.toJson();

      expect(json['id'], 'user-123');
      expect(json['email'], 'test@example.com');
      expect(json['phone'], '0912345678');
      expect(json['role'], 'supplier');
      expect(json['name'], 'Test User');
      expect(json['avatar'], 'https://example.com/avatar.jpg');
      expect(json['createdAt'], '2024-01-01T00:00:00.000Z');
      expect(json['updatedAt'], '2024-01-02T00:00:00.000Z');
    });
  });
}
