import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'features/auth/presentation/pages/login_page.dart';
import 'features/auth/presentation/pages/register_page.dart';
import 'features/dashboard/presentation/pages/dashboard_page.dart';
import 'features/upstream_market/presentation/pages/upstream_market_page.dart';
import 'features/groups/presentation/pages/groups_list_page.dart';
import 'features/shop/presentation/pages/shop_products_list_page.dart';
import 'features/orders/presentation/pages/orders_list_page.dart';
import 'features/analytics/presentation/pages/analytics_dashboard_page.dart';

void main() {
  runApp(const LeaderApp());
}

class LeaderApp extends StatelessWidget {
  const LeaderApp({super.key});

  @override
  Widget build(BuildContext context) {
    final router = GoRouter(
      routes: [
        GoRoute(
          path: '/',
          redirect: (context, state) => '/login',
        ),
        GoRoute(
          path: '/login',
          builder: (context, state) => const LoginPage(),
        ),
        GoRoute(
          path: '/register',
          builder: (context, state) => const RegisterPage(),
        ),
        GoRoute(
          path: '/dashboard',
          builder: (context, state) => const DashboardPage(),
        ),
        GoRoute(
          path: '/groups',
          builder: (context, state) => const GroupsListPage(),
        ),
        GoRoute(
          path: '/orders',
          builder: (context, state) => const OrdersListPage(),
        ),
        GoRoute(
          path: '/upstream-market',
          builder: (context, state) => const UpstreamMarketPage(),
        ),
        GoRoute(
          path: '/products',
          builder: (context, state) => const ShopProductsListPage(),
        ),
        GoRoute(
          path: '/analytics',
          builder: (context, state) => const AnalyticsDashboardPage(),
        ),
      ],
    );

    return ProviderScope(
      child: MaterialApp.router(
        title: '團購主平台',
        theme: ThemeData(
          primarySwatch: Colors.green,
          useMaterial3: true,
        ),
        routerConfig: router,
      ),
    );
  }
}
