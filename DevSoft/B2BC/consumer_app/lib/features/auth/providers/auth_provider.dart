import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_lib/shared_lib.dart';

class AuthState {
  final bool isAuthenticated;
  final bool isLoading;
  final String? error;
  final Map<String, dynamic>? currentUser;

  const AuthState({
    this.isAuthenticated = false,
    this.isLoading = false,
    this.error,
    this.currentUser,
  });

  AuthState copyWith({
    bool? isAuthenticated,
    bool? isLoading,
    String? error,
    Map<String, dynamic>? currentUser,
  }) {
    return AuthState(
      isAuthenticated: isAuthenticated ?? this.isAuthenticated,
      isLoading: isLoading ?? this.isLoading,
      error: error,
      currentUser: currentUser ?? this.currentUser,
    );
  }
}

class AuthNotifier extends StateNotifier<AuthState> {
  final AuthService _authService;

  AuthNotifier(this._authService) : super(const AuthState());

  Future<void> login(String phone, String password) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final result = await _authService.loginWithPassword(phone, password);
      if (result != null) {
        state = AuthState(
          isAuthenticated: true,
          currentUser: result.toJson(),
        );
      } else {
        state = state.copyWith(isLoading: false, error: '登入失敗');
      }
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  Future<void> register(Map<String, dynamic> data) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final result = await _authService.register(data);
      if (result != null) {
        state = AuthState(
          isAuthenticated: true,
          currentUser: result.toJson(),
        );
      } else {
        state = state.copyWith(isLoading: false, error: '註冊失敗');
      }
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  Future<void> logout() async {
    await _authService.logout();
    state = const AuthState();
  }
}

final authProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  final pb = PocketBase('http://localhost:8090');
  final storage = FlutterSecureStorage();
  final authService =
      AuthService(pb: pb, storage: storage, authCollection: 'consumers_auth');
  return AuthNotifier(authService);
});
