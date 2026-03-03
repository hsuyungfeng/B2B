import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'api_client.dart';
import '../models/user.dart';

// 認證服務
class AuthService {
  final ApiClient _apiClient;

  AuthService(this._apiClient);

  // 登入
  Future<LoginResponse> login(String email, String password) async {
    final response = await _apiClient.post(
      '/auth/login',
      data: {'email': email, 'password': password},
    );

    return LoginResponse.fromJson(response.data);
  }

  // 註冊
  Future<LoginResponse> register({
    required String email,
    required String password,
    required String role,
    required String name,
    String? phone,
  }) async {
    final response = await _apiClient.post(
      '/auth/register',
      data: RegisterRequest(
        email: email,
        password: password,
        role: role,
        name: name,
        phone: phone,
      ).toJson(),
    );

    return LoginResponse.fromJson(response.data);
  }

  // 刷新 token
  Future<RefreshTokenResponse> refreshToken(String refreshToken) async {
    final response = await _apiClient.post(
      '/auth/refresh',
      data: {'refreshToken': refreshToken},
    );

    return RefreshTokenResponse.fromJson(response.data);
  }

  // 取得當前用戶資料
  Future<User> getCurrentUser() async {
    final response = await _apiClient.get('/auth/me');
    return User.fromJson(response.data);
  }

  // 登出
  Future<void> logout() async {
    await _apiClient.post('/auth/logout');
  }
}

// Provider
final authServiceProvider = Provider<AuthService>((ref) {
  final apiClient = ref.watch(apiClientProvider);
  return AuthService(apiClient);
});
