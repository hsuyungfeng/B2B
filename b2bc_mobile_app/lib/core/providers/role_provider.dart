import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../models/user.dart';

// 角色狀態
class RoleState {
  final UserRole? selectedRole;
  final List<UserRole> availableRoles;
  final bool isLoading;

  const RoleState({
    this.selectedRole,
    this.availableRoles = const [],
    this.isLoading = false,
  });

  RoleState copyWith({
    UserRole? selectedRole,
    List<UserRole>? availableRoles,
    bool? isLoading,
  }) {
    return RoleState(
      selectedRole: selectedRole ?? this.selectedRole,
      availableRoles: availableRoles ?? this.availableRoles,
      isLoading: isLoading ?? this.isLoading,
    );
  }
}

// 角色 Provider
class RoleNotifier extends StateNotifier<RoleState> {
  RoleNotifier() : super(const RoleState());

  // 設定可用角色 (從用戶資料取得)
  void setAvailableRoles(List<UserRole> roles) {
    state = state.copyWith(availableRoles: roles);

    // 如果只有一個角色，自動選擇
    if (roles.length == 1 && state.selectedRole == null) {
      state = state.copyWith(selectedRole: roles.first);
    }
  }

  // 選擇角色
  void selectRole(UserRole role) {
    if (state.availableRoles.contains(role)) {
      state = state.copyWith(selectedRole: role);
    }
  }

  // 清除選擇
  void clearSelection() {
    state = state.copyWith(selectedRole: null);
  }

  // 檢查是否有可用角色
  bool hasAvailableRoles() {
    return state.availableRoles.isNotEmpty;
  }

  // 檢查是否需要選擇角色
  bool needsRoleSelection() {
    return state.availableRoles.length > 1 && state.selectedRole == null;
  }
}

// Provider
final roleProvider = StateNotifierProvider<RoleNotifier, RoleState>((ref) {
  return RoleNotifier();
});
