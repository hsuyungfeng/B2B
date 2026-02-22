import 'package:pocketbase/pocketbase.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// 三端認證服務
class AuthService {
  final PocketBase pb;
  final FlutterSecureStorage storage;
  final String
      authCollection; // 'suppliers_auth' | 'leaders_auth' | 'consumers_auth'

  AuthService({
    required this.pb,
    required this.storage,
    required this.authCollection,
  });

  /// 檢查是否已認證
  bool get isAuthenticated =>
      pb.authStore.isValid &&
      pb.authStore.record?.collectionName == authCollection;

  /// 取得當前使用者
  RecordModel? get currentUser => isAuthenticated ? pb.authStore.record : null;

  /// 取得使用者 ID
  String? get userId => currentUser?.id;

  /// 取得使用者名稱
  String? get userName {
    final user = currentUser;
    if (user == null) return null;

    switch (authCollection) {
      case 'suppliers_auth':
        return user.getStringValue('company_name');
      case 'leaders_auth':
        return user.getStringValue('name');
      case 'consumers_auth':
        return user.getStringValue('name');
      default:
        return user.getStringValue('name') ?? user.getStringValue('email');
    }
  }

  /// 使用 Email + Password 登入
  Future<RecordModel> loginWithPassword(String email, String password) async {
    try {
      final auth =
          await pb.collection(authCollection).authWithPassword(email, password);

      // 儲存 token
      if (auth.token != null) {
        await storage.write(key: 'auth_token', value: auth.token);
        await storage.write(key: 'auth_collection', value: authCollection);
      }

      return auth.record!;
    } catch (e) {
      throw Exception('登入失敗: $e');
    }
  }

  /// 使用 OAuth2 登入
  Future<RecordModel> loginWithOAuth2(String provider) async {
    try {
      // 這裡需要設定 OAuth2 提供者
      // 實際應用中需要配置 PocketBase 的 OAuth2 設定
      throw UnimplementedError('OAuth2 登入尚未實作');
    } catch (e) {
      throw Exception('OAuth2 登入失敗: $e');
    }
  }

  /// 註冊新使用者
  Future<RecordModel> register(Map<String, dynamic> data) async {
    try {
      // 建立使用者
      final record = await pb.collection(authCollection).create(body: data);

      // 自動登入
      final email = data['email'] as String? ?? data['phone'] as String?;
      final password = data['password'] as String?;

      if (email != null && password != null) {
        await loginWithPassword(email, password);
      }

      return record;
    } catch (e) {
      throw Exception('註冊失敗: $e');
    }
  }

  /// 註冊供應商
  Future<RecordModel> registerSupplier({
    required String email,
    required String password,
    required String companyName,
    required String taxId,
    required String address,
    required String contactPerson,
    required String phone,
  }) async {
    final data = {
      'email': email,
      'password': password,
      'passwordConfirm': password,
      'company_name': companyName,
      'tax_id': taxId,
      'address': address,
      'contact_person': contactPerson,
      'phone': phone,
      'status': 'pending', // 等待審核
    };

    return await register(data);
  }

  /// 註冊團購主
  Future<RecordModel> registerLeader({
    required String email,
    required String password,
    required String name,
    required String area,
    required double latitude,
    required double longitude,
    required String phone,
  }) async {
    final data = {
      'email': email,
      'password': password,
      'passwordConfirm': password,
      'name': name,
      'area': area,
      'latitude': latitude,
      'longitude': longitude,
      'radius_km': 5.0, // 預設 5km
      'rating': 5.0, // 預設評分
      'phone': phone,
      'status': 'active',
    };

    return await register(data);
  }

  /// 註冊消費者
  Future<RecordModel> registerConsumer({
    required String phone,
    required String name,
    required String address,
    double? latitude,
    double? longitude,
  }) async {
    final data = {
      'phone': phone,
      'name': name,
      'address': address,
      'latitude': latitude ?? 0.0,
      'longitude': longitude ?? 0.0,
    };

    return await register(data);
  }

  /// 登出
  Future<void> logout() async {
    pb.authStore.clear();
    await storage.delete(key: 'auth_token');
    await storage.delete(key: 'auth_collection');
  }

  /// 從儲存恢復登入狀態
  Future<bool> restoreAuth() async {
    try {
      final token = await storage.read(key: 'auth_token');
      final collection = await storage.read(key: 'auth_collection');

      if (token != null && collection == authCollection) {
        pb.authStore.save(token, pb.authStore.record);
        return true;
      }

      return false;
    } catch (e) {
      return false;
    }
  }

  /// 更新使用者資料
  Future<RecordModel> updateProfile(Map<String, dynamic> data) async {
    final user = currentUser;
    if (user == null) {
      throw Exception('未登入');
    }

    try {
      return await pb.collection(authCollection).update(user.id, body: data);
    } catch (e) {
      throw Exception('更新失敗: $e');
    }
  }

  /// 變更密碼
  Future<void> changePassword(
      String currentPassword, String newPassword) async {
    final user = currentUser;
    if (user == null) {
      throw Exception('未登入');
    }

    try {
      await pb.collection(authCollection).update(user.id, body: {
        'oldPassword': currentPassword,
        'password': newPassword,
        'passwordConfirm': newPassword,
      });
    } catch (e) {
      throw Exception('變更密碼失敗: $e');
    }
  }

  /// 請求重設密碼
  Future<void> requestPasswordReset(String email) async {
    try {
      await pb.collection(authCollection).requestPasswordReset(email);
    } catch (e) {
      throw Exception('請求重設密碼失敗: $e');
    }
  }

  /// 確認重設密碼
  Future<void> confirmPasswordReset(String token, String newPassword) async {
    try {
      await pb
          .collection(authCollection)
          .confirmPasswordReset(token, newPassword, newPassword);
    } catch (e) {
      throw Exception('確認重設密碼失敗: $e');
    }
  }

  /// 驗證 Email
  Future<void> verifyEmail(String token) async {
    try {
      await pb.collection(authCollection).confirmVerification(token);
    } catch (e) {
      throw Exception('驗證 Email 失敗: $e');
    }
  }

  /// 請求 Email 驗證
  Future<void> requestEmailVerification(String email) async {
    try {
      await pb.collection(authCollection).requestVerification(email);
    } catch (e) {
      throw Exception('請求 Email 驗證失敗: $e');
    }
  }
}
