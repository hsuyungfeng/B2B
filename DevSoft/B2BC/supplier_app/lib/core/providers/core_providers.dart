import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_lib/shared_lib.dart';

// PocketBase 實例
final pocketBaseProvider = Provider<PocketBase>((ref) {
  return PocketBase('http://localhost:8090');
});

// 安全儲存
final secureStorageProvider = Provider<FlutterSecureStorage>((ref) {
  return const FlutterSecureStorage();
});

// PbService
final pbServiceProvider = Provider<PbService>((ref) {
  final pb = ref.watch(pocketBaseProvider);
  return PbService(pb);
});

// AuthService for suppliers
final authServiceProvider = Provider<AuthService>((ref) {
  final pb = ref.watch(pocketBaseProvider);
  final storage = ref.watch(secureStorageProvider);
  return AuthService(
      pb: pb, storage: storage, authCollection: 'suppliers_auth');
});

// 供應商認證狀態
final supplierAuthStateProvider =
    StateNotifierProvider<SupplierAuthNotifier, AuthState>((ref) {
  final authService = ref.watch(authServiceProvider);
  return SupplierAuthNotifier(authService);
});

class SupplierAuthNotifier extends StateNotifier<AuthState> {
  final AuthService _authService;

  SupplierAuthNotifier(this._authService) : super(const AuthState());

  Future<void> login(String email, String password) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final result = await _authService.loginWithPassword(email, password);
      if (result != null) {
        state = AuthState(
          status: AuthStatus.authenticated,
          currentUser: result.toJson(),
          isLoading: false,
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
          status: AuthStatus.authenticated,
          currentUser: result.toJson(),
          isLoading: false,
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

  Future<void> restoreAuth() async {
    state = state.copyWith(isLoading: true);
    try {
      final restored = await _authService.restoreAuth();
      if (restored && _authService.isAuthenticated) {
        state = AuthState(
          status: AuthStatus.authenticated,
          currentUser: _authService.currentUser?.toJson(),
          isLoading: false,
        );
      } else {
        state = const AuthState();
      }
    } catch (e) {
      state = const AuthState();
    } finally {
      state = state.copyWith(isLoading: false);
    }
  }
}

// 供應商資訊
final supplierInfoProvider = Provider<Map<String, dynamic>?>((ref) {
  final authState = ref.watch(supplierAuthStateProvider);
  return authState.currentUser;
});

// 供應商 ID
final supplierIdProvider = Provider<String?>((ref) {
  final supplierInfo = ref.watch(supplierInfoProvider);
  return supplierInfo?['id'] as String?;
});

// 供應商名稱
final supplierNameProvider = Provider<String?>((ref) {
  final supplierInfo = ref.watch(supplierInfoProvider);
  return supplierInfo?['company_name'] as String?;
});

// 供應商稅籍編號
final supplierTaxIdProvider = Provider<String?>((ref) {
  final supplierInfo = ref.watch(supplierInfoProvider);
  return supplierInfo?['tax_id'] as String?;
});

// 供應商聯絡人
final supplierContactPersonProvider = Provider<String?>((ref) {
  final supplierInfo = ref.watch(supplierInfoProvider);
  return supplierInfo?['contact_person'] as String?;
});

// 供應商電話
final supplierPhoneProvider = Provider<String?>((ref) {
  final supplierInfo = ref.watch(supplierInfoProvider);
  return supplierInfo?['phone'] as String?;
});

// 供應商地址
final supplierAddressProvider = Provider<String?>((ref) {
  final supplierInfo = ref.watch(supplierInfoProvider);
  return supplierInfo?['address'] as String?;
});

// 供應商狀態
final supplierStatusProvider = Provider<String?>((ref) {
  final supplierInfo = ref.watch(supplierInfoProvider);
  return supplierInfo?['status'] as String?;
});

// 供應商是否已認證
final supplierIsAuthenticatedProvider = Provider<bool>((ref) {
  final authState = ref.watch(supplierAuthStateProvider);
  return authState.isAuthenticated;
});

// 供應商是否正在載入
final supplierIsLoadingProvider = Provider<bool>((ref) {
  final authState = ref.watch(supplierAuthStateProvider);
  return authState.isLoading;
});

// 供應商錯誤訊息
final supplierErrorProvider = Provider<String?>((ref) {
  final authState = ref.watch(supplierAuthStateProvider);
  return authState.error;
});
