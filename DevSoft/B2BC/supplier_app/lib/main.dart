import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:shared_lib/shared_lib.dart';

import 'features/auth/presentation/pages/login_page.dart';
import 'features/dashboard/presentation/pages/dashboard_page.dart';
import 'features/products/presentation/pages/b2b_products_list_page.dart';
import 'features/products/presentation/pages/b2b_product_detail_page.dart';
import 'features/orders/presentation/pages/b2b_orders_list_page.dart';
import 'features/finance/presentation/pages/finance_dashboard_page.dart';
import 'features/profile/presentation/pages/profile_page.dart';
import 'test_ui_page.dart';

void main() {
  runApp(const SupplierApp());
}

class SupplierApp extends StatelessWidget {
  const SupplierApp({super.key});

  @override
  Widget build(BuildContext context) {
    final router = GoRouter(
      routes: [
        GoRoute(
          path: '/',
          redirect: (context, state) => '/supplier/dashboard',
        ),
        GoRoute(
          path: '/login',
          builder: (context, state) => const LoginPage(),
        ),
        GoRoute(
          path: '/supplier/dashboard',
          builder: (context, state) => const DashboardPage(),
        ),
        GoRoute(
          path: '/supplier/products',
          builder: (context, state) => const B2BProductsListPage(),
        ),
        GoRoute(
          path: '/supplier/products/new',
          builder: (context, state) => const Scaffold(
            body: Center(child: Text('新增商品頁面 (待實作)')),
          ),
        ),
        GoRoute(
          path: '/supplier/products/:id',
          builder: (context, state) {
            final productId = state.pathParameters['id']!;
            return B2BProductDetailPage(productId: productId);
          },
        ),
        GoRoute(
          path: '/supplier/orders',
          builder: (context, state) => const B2BOrdersListPage(),
        ),
        GoRoute(
          path: '/supplier/finance',
          builder: (context, state) => const FinanceDashboardPage(),
        ),
        GoRoute(
          path: '/supplier/profile',
          builder: (context, state) => const ProfilePage(),
        ),
        GoRoute(
          path: '/test',
          builder: (context, state) => const TestUIPage(),
        ),
      ],
    );

    return ProviderScope(
      child: MaterialApp.router(
        title: '供應商平台',
        theme: ThemeData(
          primarySwatch: Colors.blue,
          useMaterial3: true,
        ),
        routerConfig: router,
      ),
    );
  }
}
