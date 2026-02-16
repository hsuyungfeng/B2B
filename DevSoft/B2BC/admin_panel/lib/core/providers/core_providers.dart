import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:shared_lib/services/pb_service.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:admin_panel/features/dashboard/presentation/pages/dashboard_page.dart';
import 'package:admin_panel/features/suppliers/presentation/pages/suppliers_page.dart';

// PocketBase 實例
final pbProvider = Provider<PocketBase>((ref) {
  return PocketBase('http://localhost:8090');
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
    ],
  );
});
