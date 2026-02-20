import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../features/auth/presentation/pages/login_page.dart';
import '../../features/auth/presentation/pages/register_page.dart';
import '../../features/browse/presentation/pages/home_page.dart';
import '../../features/browse/presentation/pages/product_detail_page.dart';
import '../../features/orders/presentation/pages/my_orders_page.dart';
import '../../features/orders/presentation/pages/order_confirm_page.dart';
import '../../features/pickup/presentation/pages/pickup_page.dart';
import '../../features/profile/presentation/pages/profile_page.dart';

class AppRouter {
  static final GoRouter router = GoRouter(
    initialLocation: '/',
    routes: [
      // 首頁
      GoRoute(
        path: '/',
        name: 'home',
        pageBuilder: (context, state) => MaterialPage(
          key: state.pageKey,
          child: const HomePage(),
        ),
      ),

      // 認證相關
      GoRoute(
        path: '/login',
        name: 'login',
        pageBuilder: (context, state) => MaterialPage(
          key: state.pageKey,
          child: const LoginPage(),
        ),
      ),
      GoRoute(
        path: '/register',
        name: 'register',
        pageBuilder: (context, state) => MaterialPage(
          key: state.pageKey,
          child: const RegisterPage(),
        ),
      ),

      // 商品瀏覽
      GoRoute(
        path: '/product/:id',
        name: 'product_detail',
        pageBuilder: (context, state) {
          final productId = state.pathParameters['id']!;
          return MaterialPage(
            key: state.pageKey,
            child: ProductDetailPage(productId: productId),
          );
        },
      ),

      // 訂單相關
      GoRoute(
        path: '/order/confirm',
        name: 'order_confirm',
        pageBuilder: (context, state) => MaterialPage(
          key: state.pageKey,
          child: const OrderConfirmPage(),
        ),
      ),
      GoRoute(
        path: '/orders',
        name: 'my_orders',
        pageBuilder: (context, state) => MaterialPage(
          key: state.pageKey,
          child: const MyOrdersPage(),
        ),
      ),

      // 取貨相關
      GoRoute(
        path: '/pickup/:orderId',
        name: 'pickup',
        pageBuilder: (context, state) {
          final orderId = state.pathParameters['orderId']!;
          return MaterialPage(
            key: state.pageKey,
            child: PickupPage(orderId: orderId),
          );
        },
      ),

      // 個人資料
      GoRoute(
        path: '/profile',
        name: 'profile',
        pageBuilder: (context, state) => MaterialPage(
          key: state.pageKey,
          child: const ProfilePage(),
        ),
      ),
    ],
  );
}
