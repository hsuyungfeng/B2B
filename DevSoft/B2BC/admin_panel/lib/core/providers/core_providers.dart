import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:shared_lib/services/pb_service.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:admin_panel/features/dashboard/presentation/pages/dashboard_page.dart';
import 'package:admin_panel/features/suppliers/presentation/pages/suppliers_page.dart';
import 'package:admin_panel/features/leaders/presentation/pages/leaders_page.dart';
import 'package:admin_panel/features/consumers/presentation/pages/consumers_page.dart';
import 'package:admin_panel/features/billing/presentation/pages/billing_page.dart';
import 'package:admin_panel/features/reports/presentation/pages/reports_page.dart';

// PocketBase 實例
final pbProvider = Provider<PocketBase>((ref) {
  return PocketBase('http://localhost:8091');
});

// PbService
final pbServiceProvider = Provider<PbService>((ref) {
  return PbService(ref.watch(pbProvider));
});

// 路由配置
final routerProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: '/admin/dashboard',
    routes: [
      GoRoute(
        path: '/admin/dashboard',
        builder: (context, state) => const DashboardPage(),
      ),
      GoRoute(
        path: '/admin/suppliers',
        builder: (context, state) => const SuppliersPage(),
      ),
      GoRoute(
        path: '/admin/leaders',
        builder: (context, state) => const LeadersPage(),
      ),
      GoRoute(
        path: '/admin/consumers',
        builder: (context, state) => const ConsumersPage(),
      ),
      GoRoute(
        path: '/admin/billing',
        builder: (context, state) => const BillingPage(),
      ),
      GoRoute(
        path: '/admin/reports',
        builder: (context, state) => const ReportsPage(),
      ),
    ],
  );
});
