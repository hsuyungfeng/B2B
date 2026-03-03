import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../api/auth_service.dart';

// 認證狀態
class AuthState {
  final bool isAuthenticated;
  final String? accessToken;
  final String? refreshToken;
  final String? userId;
  final String? userRole;
  final bool isLoading;
  final String? error;

  const AuthState({
    this.isAuthenticated = false,
    this.accessToken,
    this.refreshToken,
    this.userId,
    this.userRole,
    this.isLoading = false,
    this.error,
  });

  AuthState copyWith({
    bool? isAuthenticated,
    String? accessToken,
    String? refreshToken,
    String? userId,
    String? userRole,
    bool? isLoading,
    String? error,
  }) {
    return AuthState(
      isAuthenticated: isAuthenticated ?? this.isAuthenticated,
      accessToken: accessToken ?? this.accessToken,
      refreshToken: refreshToken ?? this.refreshToken,
      userId: userId ?? this.userId,
      userRole: userRole ?? this.userRole,
      isLoading: isLoading ?? this.isLoading,
      error: error ?? this.error,
    );
  }
}

// 認證 Provider
class AuthNotifier extends StateNotifier<AuthState> {
  final AuthService _authService;
  final FlutterSecureStorage _secureStorage;

  AuthNotifier(this._authService, this._secureStorage)
      : super(const AuthState());

  // 初始化 - 從本地儲存載入 token
  Future<void> initialize() async {
    try {
      state = state.copyWith(isLoading: true);

      final accessToken = await _secureStorage.read(key: 'access_token');
      final refreshToken = await _secureStorage.read(key: 'refresh_token');
      final userId = await _secureStorage.read(key: 'user_id');
      final userRole = await _secureStorage.read(key: 'user_role');

      if (accessToken != null && refreshToken != null) {
        state = state.copyWith(
          isAuthenticated: true,
          accessToken: accessToken,
          refreshToken: refreshToken,
          userId: userId,
          userRole: userRole,
        );
      }
    } catch (e) {
      state = state.copyWith(error: '初始化失敗: $e');
    } finally {
      state = state.copyWith(isLoading: false);
    }
  }

  // 登入
  Future<void> login(String email, String password) async {
    try {
      state = state.copyWith(isLoading: true, error: null);

      final response = await _authService.login(email, password);

      // 儲存 token 到本地儲存
      await _secureStorage.write(
        key: 'access_token',
        value: response.accessToken,
      );
      await _secureStorage.write(
        key: 'refresh_token',
        value: response.refreshToken,
      );
      await _secureStorage.write(key: 'user_id', value: response.user.id);
      await _secureStorage.write(
          key: 'user_role', value: response.user.role.value);

      state = state.copyWith(
        isAuthenticated: true,
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        userId: response.user.id,
        userRole: response.user.role.value,
      );
    } catch (e) {
      state = state.copyWith(error: '登入失敗: $e');
    } finally {
      state = state.copyWith(isLoading: false);
    }
  }

  // 註冊
  Future<void> register({
    required String email,
    required String password,
    required String role,
    required String name,
    String? phone,
  }) async {
    try {
      state = state.copyWith(isLoading: true, error: null);

      final _ = await _authService.register(
        email: email,
        password: password,
        role: role,
        name: name,
        phone: phone,
      );

      // 自動登入
      await login(email, password);
    } catch (e) {
      state = state.copyWith(error: '註冊失敗: $e');
      rethrow;
    } finally {
      state = state.copyWith(isLoading: false);
    }
  }

  // 登出
  Future<void> logout() async {
    try {
      state = state.copyWith(isLoading: true);

      // 清除本地儲存
      await _secureStorage.delete(key: 'access_token');
      await _secureStorage.delete(key: 'refresh_token');
      await _secureStorage.delete(key: 'user_id');
      await _secureStorage.delete(key: 'user_role');

      state = const AuthState();
    } catch (e) {
      state = state.copyWith(error: '登出失敗: $e');
    } finally {
      state = state.copyWith(isLoading: false);
    }
  }

  // 刷新 token
  Future<void> refreshToken() async {
    try {
      final refreshToken = state.refreshToken;
      if (refreshToken == null) {
        throw Exception('沒有 refresh token');
      }

      final response = await _authService.refreshToken(refreshToken);

      // 更新本地儲存
      await _secureStorage.write(
        key: 'access_token',
        value: response.accessToken,
      );
      await _secureStorage.write(
        key: 'refresh_token',
        value: response.refreshToken,
      );

      state = state.copyWith(
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
      );
    } catch (e) {
      // 刷新失敗，強制登出
      await logout();
    }
  }
}

// Provider
final authProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  final authService = ref.watch(authServiceProvider);
  final secureStorage = FlutterSecureStorage();
  return AuthNotifier(authService, secureStorage);
});
