import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/models/user.dart';
import '../../../../core/providers/auth_provider.dart';
import '../../../../core/providers/role_provider.dart';

class RoleSelectorPage extends ConsumerStatefulWidget {
  const RoleSelectorPage({super.key});

  @override
  ConsumerState<RoleSelectorPage> createState() => _RoleSelectorPageState();
}

class _RoleSelectorPageState extends ConsumerState<RoleSelectorPage> {
  @override
  void initState() {
    super.initState();
    _initializeAvailableRoles();
  }

  void _initializeAvailableRoles() {
    final authState = ref.read(authProvider);
    if (authState.userRole != null) {
      // 目前只支援單一角色，未來可擴展為多角色
      final userRole = UserRole.fromString(authState.userRole!);
      ref.read(roleProvider.notifier).setAvailableRoles([userRole]);
    }
  }

  void _handleRoleSelection(UserRole role) {
    ref.read(roleProvider.notifier).selectRole(role);

    // 根據選擇的角色導航到對應的首頁
    switch (role) {
      case UserRole.consumer:
        context.go('/consumer/home');
        break;
      case UserRole.leader:
        context.go('/leader/dashboard');
        break;
      case UserRole.supplier:
        context.go('/supplier/dashboard');
        break;
      case UserRole.superAdmin:
        context.go('/admin/dashboard');
        break;
    }
  }

  void _handleLogout() async {
    await ref.read(authProvider.notifier).logout();
    if (mounted) {
      context.go('/login');
    }
  }

  @override
  Widget build(BuildContext context) {
    final roleState = ref.watch(roleProvider);
    final authState = ref.watch(authProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('選擇角色'),
        actions: [
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: _handleLogout,
            tooltip: '登出',
          ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 歡迎訊息
            const Text(
              '歡迎回來！',
              style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            Text(
              authState.userId != null
                  ? '用戶: ${authState.userId!.substring(0, 8)}...'
                  : '歡迎使用 B2BC 平台',
              style: const TextStyle(fontSize: 16, color: Colors.grey),
            ),
            const SizedBox(height: 32),

            // 角色選擇標題
            const Text(
              '請選擇您要使用的角色',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 16),

            // 角色卡片列表
            Expanded(
              child: ListView(
                children: [
                  // 消費者角色
                  _buildRoleCard(
                    role: UserRole.consumer,
                    title: '消費者',
                    description: '購買團購商品，享受優惠價格',
                    icon: Icons.shopping_cart,
                    color: Colors.blue,
                    isAvailable: roleState.availableRoles.contains(
                      UserRole.consumer,
                    ),
                  ),
                  const SizedBox(height: 16),

                  // 團購主角色
                  _buildRoleCard(
                    role: UserRole.leader,
                    title: '團購主',
                    description: '組織團購，向供應商採購商品並銷售給消費者',
                    icon: Icons.group,
                    color: Colors.green,
                    isAvailable: roleState.availableRoles.contains(
                      UserRole.leader,
                    ),
                  ),
                  const SizedBox(height: 16),

                  // 供應商角色
                  _buildRoleCard(
                    role: UserRole.supplier,
                    title: '供應商',
                    description: '提供商品給團購主，擴大銷售渠道',
                    icon: Icons.store,
                    color: Colors.orange,
                    isAvailable: roleState.availableRoles.contains(
                      UserRole.supplier,
                    ),
                  ),
                  const SizedBox(height: 16),

                  // 管理員角色
                  _buildRoleCard(
                    role: UserRole.superAdmin,
                    title: '管理員',
                    description: '管理平台，監控系統運作',
                    icon: Icons.admin_panel_settings,
                    color: Colors.purple,
                    isAvailable: roleState.availableRoles.contains(
                      UserRole.superAdmin,
                    ),
                  ),
                ],
              ),
            ),

            // 提示訊息
            if (roleState.availableRoles.isEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 16),
                child: Text(
                  '您目前沒有任何可用角色，請聯繫管理員',
                  style: TextStyle(color: Colors.red, fontSize: 14),
                  textAlign: TextAlign.center,
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildRoleCard({
    required UserRole role,
    required String title,
    required String description,
    required IconData icon,
    required Color color,
    required bool isAvailable,
  }) {
    return Card(
      elevation: 4,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(
          color: isAvailable
              ? color
                  .withAlpha(76) // Equivalent to 0.3 opacity (255 * 0.3 ≈ 76)
              : Colors.grey
                  .withAlpha(76), // Equivalent to 0.3 opacity (255 * 0.3 ≈ 76)
          width: 1,
        ),
      ),
      child: InkWell(
        onTap: isAvailable ? () => _handleRoleSelection(role) : null,
        borderRadius: BorderRadius.circular(12),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              // 圖示
              Container(
                width: 60,
                height: 60,
                decoration: BoxDecoration(
                  color: color.withAlpha(
                      25), // Equivalent to 0.1 opacity (255 * 0.1 ≈ 25)
                  borderRadius: BorderRadius.circular(30),
                ),
                child: Icon(
                  icon,
                  size: 32,
                  color: isAvailable ? color : Colors.grey,
                ),
              ),
              const SizedBox(width: 16),

              // 文字內容
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                        color: isAvailable ? Colors.black : Colors.grey,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      description,
                      style: TextStyle(
                        fontSize: 14,
                        color: isAvailable ? Colors.grey : Colors.grey[400],
                      ),
                    ),
                  ],
                ),
              ),

              // 狀態指示器
              if (!isAvailable)
                const Padding(
                  padding: EdgeInsets.only(left: 8),
                  child: Icon(Icons.lock, color: Colors.grey, size: 20),
                )
              else
                const Padding(
                  padding: EdgeInsets.only(left: 8),
                  child: Icon(
                    Icons.arrow_forward_ios,
                    color: Colors.grey,
                    size: 16,
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
