import 'package:pocketbase/pocketbase.dart';

/// 認證狀態枚舉
enum AuthStatus { initial, authenticated, unauthenticated, loading }

/// 認證狀態模型
class AuthState {
  final AuthStatus status;
  final Map<String, dynamic>? currentUser;
  final String? error;
  final bool isLoading;

  const AuthState({
    this.status = AuthStatus.initial,
    this.currentUser,
    this.error,
    this.isLoading = false,
  });

  /// 是否已認證
  bool get isAuthenticated => status == AuthStatus.authenticated;

  /// 建立複製方法
  AuthState copyWith({
    AuthStatus? status,
    Map<String, dynamic>? currentUser,
    String? error,
    bool? isLoading,
  }) {
    return AuthState(
      status: status ?? this.status,
      currentUser: currentUser ?? this.currentUser,
      error: error ?? this.error,
      isLoading: isLoading ?? this.isLoading,
    );
  }

  /// 從 RecordModel 建立 AuthState
  factory AuthState.fromRecord(RecordModel? record) {
    if (record == null) {
      return const AuthState(status: AuthStatus.unauthenticated);
    }
    return AuthState(
      status: AuthStatus.authenticated,
      currentUser: record.toJson(),
    );
  }

  @override
  String toString() {
    return 'AuthState(status: $status, isAuthenticated: $isAuthenticated, isLoading: $isLoading, error: $error)';
  }
}
