import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import 'core/models/user.dart';
import 'features/auth/presentation/pages/login_page.dart';
import 'features/auth/presentation/pages/register_page.dart';
import 'features/auth/presentation/pages/role_selector_page.dart';
import 'features/consumer/browse/presentation/pages/browse_page.dart';
import 'features/consumer/invitation/presentation/pages/invitation_page.dart';
import 'features/leader/dashboard/presentation/pages/leader_dashboard_page.dart';
import 'features/supplier/dashboard/presentation/pages/supplier_dashboard_page.dart';

// 建立路由
GoRouter createRouter({
  required bool isAuthenticated,
  required UserRole? userRole,
}) {
  return GoRouter(
    initialLocation: isAuthenticated ? _getInitialRoute(userRole) : '/login',
    routes: [
      // 登入頁面
      GoRoute(path: '/login', builder: (context, state) => const LoginPage()),

      // 註冊頁面
      GoRoute(
        path: '/register',
        builder: (context, state) => const RegisterPage(),
      ),

      // 角色選擇頁面
      GoRoute(
        path: '/role-selector',
        builder: (context, state) => const RoleSelectorPage(),
      ),

      // 消費者路由
      ..._buildConsumerRoutes(),

      // 團購主路由
      ..._buildLeaderRoutes(),

      // 供應商路由
      ..._buildSupplierRoutes(),

      // 管理員路由
      ..._buildAdminRoutes(),
    ],
    redirect: (context, state) {
      final isGoingToLogin = state.matchedLocation == '/login';
      final isGoingToRegister = state.matchedLocation == '/register';
      final isGoingToRoleSelector = state.matchedLocation == '/role-selector';

      // 如果未登入，只能訪問登入和註冊頁面
      if (!isAuthenticated) {
        if (isGoingToLogin || isGoingToRegister) {
          return null; // 允許訪問
        }
        return '/login'; // 重定向到登入
      }

      // 如果已登入但需要選擇角色
      if (userRole == null && !isGoingToRoleSelector) {
        return '/role-selector';
      }

      // 如果已登入且已選擇角色，檢查權限
      if (userRole != null) {
        final routePath = state.matchedLocation;

        // 檢查是否有權限訪問該路由
        if (!_hasPermissionForRoute(routePath, userRole)) {
          // 重定向到該角色的首頁
          return _getHomeRouteForRole(userRole);
        }
      }

      return null; // 允許訪問
    },
  );
}

// 根據角色取得初始路由
String _getInitialRoute(UserRole? userRole) {
  if (userRole == null) {
    return '/role-selector';
  }

  return _getHomeRouteForRole(userRole);
}

// 根據角色取得首頁路由
String _getHomeRouteForRole(UserRole role) {
  switch (role) {
    case UserRole.consumer:
      return '/consumer/home';
    case UserRole.leader:
      return '/leader/dashboard';
    case UserRole.supplier:
      return '/supplier/dashboard';
    case UserRole.superAdmin:
      return '/admin/dashboard';
  }
}

// 檢查是否有權限訪問路由
bool _hasPermissionForRoute(String routePath, UserRole role) {
  // 消費者路由
  if (routePath.startsWith('/consumer')) {
    return role == UserRole.consumer;
  }

  // 團購主路由
  if (routePath.startsWith('/leader')) {
    return role == UserRole.leader;
  }

  // 供應商路由
  if (routePath.startsWith('/supplier')) {
    return role == UserRole.supplier;
  }

  // 管理員路由
  if (routePath.startsWith('/admin')) {
    return role == UserRole.superAdmin;
  }

  // 共用路由 (登入、註冊、角色選擇)
  if (routePath == '/login' ||
      routePath == '/register' ||
      routePath == '/role-selector') {
    return true;
  }

  return false;
}

// 建立消費者路由
List<GoRoute> _buildConsumerRoutes() {
  return [
    GoRoute(
      path: '/consumer/home',
      builder: (context, state) => const ConsumerBrowsePage(), // 消費者首頁（瀏覽商品）
    ),
    GoRoute(
      path: '/consumer/browse',
      builder: (context, state) => const ConsumerBrowsePage(), // 瀏覽商品
    ),
    GoRoute(
      path: '/consumer/orders',
      builder: (context, state) => const Placeholder(), // TODO: 我的訂單
    ),
    GoRoute(
      path: '/consumer/invitations',
      builder: (context, state) => const ConsumerInvitationPage(), // 邀請團購主
    ),
    GoRoute(
      path: '/consumer/profile',
      builder: (context, state) => const Placeholder(), // TODO: 個人資料
    ),
  ];
}

// 建立團購主路由
List<GoRoute> _buildLeaderRoutes() {
  return [
    GoRoute(
      path: '/leader/dashboard',
      builder: (context, state) => const LeaderDashboardPage(), // 團購主儀表板
    ),
    GoRoute(
      path: '/leader/b2b-purchase',
      builder: (context, state) => const Placeholder(), // TODO: B2B 採購
    ),
    GoRoute(
      path: '/leader/b2c-sales',
      builder: (context, state) => const Placeholder(), // TODO: B2C 銷售
    ),
    GoRoute(
      path: '/leader/groups',
      builder: (context, state) => const Placeholder(), // TODO: 團購管理
    ),
    GoRoute(
      path: '/leader/pickup-points',
      builder: (context, state) => const Placeholder(), // TODO: 取貨點管理
    ),
    GoRoute(
      path: '/leader/analytics',
      builder: (context, state) => const Placeholder(), // TODO: 分析報表
    ),
  ];
}

// 建立供應商路由
List<GoRoute> _buildSupplierRoutes() {
  return [
    GoRoute(
      path: '/supplier/dashboard',
      builder: (context, state) => const SupplierDashboardPage(), // 供應商儀表板
    ),
    GoRoute(
      path: '/supplier/products',
      builder: (context, state) => const Placeholder(), // TODO: B2B 商品管理
    ),
    GoRoute(
      path: '/supplier/orders',
      builder: (context, state) => const Placeholder(), // TODO: B2B 訂單管理
    ),
    GoRoute(
      path: '/supplier/analytics',
      builder: (context, state) => const Placeholder(), // TODO: 供應商分析
    ),
  ];
}

// 建立管理員路由
List<GoRoute> _buildAdminRoutes() {
  return [
    GoRoute(
      path: '/admin/dashboard',
      builder: (context, state) => const Placeholder(), // TODO: 管理員儀表板
    ),
    GoRoute(
      path: '/admin/users',
      builder: (context, state) => const Placeholder(), // TODO: 用戶管理
    ),
    GoRoute(
      path: '/admin/reports',
      builder: (context, state) => const Placeholder(), // TODO: 報表管理
    ),
    GoRoute(
      path: '/admin/settings',
      builder: (context, state) => const Placeholder(), // TODO: 系統設定
    ),
  ];
}
