import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_lib/shared_lib.dart';

class AuthNotifier extends StateNotifier<AuthState> {
  final AuthService _authService;

  AuthNotifier(this._authService) : super(const AuthState());

  Future<void> login(String phone, String password) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final result = await _authService.loginWithPassword(phone, password);
      state = AuthState.fromRecord(result);
    } catch (e) {
      state = state.copyWith(
        status: AuthStatus.unauthenticated,
        isLoading: false,
        error: e.toString(),
      );
    }
  }

  Future<void> register(Map<String, dynamic> data) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final result = await _authService.register(data);
      state = AuthState.fromRecord(result);
    } catch (e) {
      state = state.copyWith(
        status: AuthStatus.unauthenticated,
        isLoading: false,
        error: e.toString(),
      );
    }
  }

  Future<void> logout() async {
    await _authService.logout();
    state = const AuthState(
      status: AuthStatus.unauthenticated,
    );
  }

  /// 從儲存恢復登入狀態
  Future<void> restoreAuth() async {
    state = state.copyWith(isLoading: true);
    try {
      final restored = await _authService.restoreAuth();
      if (restored && _authService.isAuthenticated) {
        state = AuthState.fromRecord(_authService.currentUser);
      } else {
        state = const AuthState(
          status: AuthStatus.unauthenticated,
          isLoading: false,
        );
      }
    } catch (e) {
      state = const AuthState(
        status: AuthStatus.unauthenticated,
        isLoading: false,
      );
    }
  }
}

final authProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  final pb = PocketBase('http://localhost:8090');
  final storage = const FlutterSecureStorage();
  final authService =
      AuthService(pb: pb, storage: storage, authCollection: 'leaders_auth');
  return AuthNotifier(authService);
});
