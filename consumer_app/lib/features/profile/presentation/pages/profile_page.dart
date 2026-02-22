import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/providers/core_providers.dart';

class ProfilePage extends ConsumerStatefulWidget {
  const ProfilePage({super.key});

  @override
  ConsumerState<ProfilePage> createState() => _ProfilePageState();
}

class _ProfilePageState extends ConsumerState<ProfilePage> {
  final List<Map<String, dynamic>> _menuItems = [
    {'icon': Icons.person, 'title': '個人資料', 'route': '/profile/edit'},
    {'icon': Icons.location_on, 'title': '收貨地址', 'route': '/profile/address'},
    {'icon': Icons.credit_card, 'title': '付款方式', 'route': '/profile/payment'},
    {'icon': Icons.shopping_bag, 'title': '我的訂單', 'route': '/orders'},
    {'icon': Icons.favorite, 'title': '我的收藏', 'route': '/profile/favorites'},
    {'icon': Icons.history, 'title': '瀏覽記錄', 'route': '/profile/history'},
    {
      'icon': Icons.notifications,
      'title': '通知設定',
      'route': '/profile/notifications'
    },
    {'icon': Icons.security, 'title': '隱私與安全', 'route': '/profile/privacy'},
    {'icon': Icons.help, 'title': '幫助中心', 'route': '/profile/help'},
    {'icon': Icons.settings, 'title': '應用設定', 'route': '/profile/settings'},
  ];

  final List<Map<String, dynamic>> _quickActions = [
    {
      'icon': Icons.wallet,
      'title': '購物金',
      'value': 'NT\$1,250',
      'color': Colors.green
    },
    {
      'icon': Icons.star,
      'title': '會員等級',
      'value': '黃金會員',
      'color': Colors.amber
    },
    {'icon': Icons.receipt, 'title': '待取貨', 'value': '2', 'color': Colors.blue},
    {
      'icon': Icons.message,
      'title': '未讀訊息',
      'value': '3',
      'color': Colors.purple
    },
  ];

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authProvider);
    final themeMode = ref.watch(themeModeProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('個人資料'),
        actions: [
          IconButton(
            icon: const Icon(Icons.settings),
            onPressed: () {
              context.go('/profile/settings');
            },
          ),
        ],
      ),
      body: SingleChildScrollView(
        child: Column(
          children: [
            // 用戶資訊卡片
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.primary.withOpacity(0.1),
              ),
              child: Column(
                children: [
                  // 頭像和基本資訊
                  Row(
                    children: [
                      // 頭像
                      Container(
                        width: 80,
                        height: 80,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: Colors.white,
                          border:
                              Border.all(color: Colors.grey[300]!, width: 2),
                        ),
                        child: const Icon(
                          Icons.person,
                          size: 40,
                          color: Colors.grey,
                        ),
                      ),
                      const SizedBox(width: 16),
                      // 用戶資訊
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              authState.isAuthenticated
                                  ? '消費者 ${authState.userId?.substring(0, 8)}...'
                                  : '訪客用戶',
                              style: const TextStyle(
                                fontSize: 20,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            const SizedBox(height: 4),
                            const Text(
                              '0912-345-678',
                              style: TextStyle(
                                fontSize: 16,
                                color: Colors.grey,
                              ),
                            ),
                            const SizedBox(height: 8),
                            Row(
                              children: [
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 12, vertical: 4),
                                  decoration: BoxDecoration(
                                    color: Colors.green.withOpacity(0.1),
                                    borderRadius: BorderRadius.circular(20),
                                    border: Border.all(color: Colors.green),
                                  ),
                                  child: const Row(
                                    children: [
                                      Icon(Icons.verified,
                                          size: 14, color: Colors.green),
                                      SizedBox(width: 4),
                                      Text(
                                        '已認證',
                                        style: TextStyle(
                                          fontSize: 12,
                                          color: Colors.green,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 12, vertical: 4),
                                  decoration: BoxDecoration(
                                    color: Colors.blue.withOpacity(0.1),
                                    borderRadius: BorderRadius.circular(20),
                                    border: Border.all(color: Colors.blue),
                                  ),
                                  child: const Row(
                                    children: [
                                      Icon(Icons.star,
                                          size: 14, color: Colors.blue),
                                      SizedBox(width: 4),
                                      Text(
                                        '黃金會員',
                                        style: TextStyle(
                                          fontSize: 12,
                                          color: Colors.blue,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                      // 編輯按鈕
                      IconButton(
                        icon: const Icon(Icons.edit, color: Colors.blue),
                        onPressed: () {
                          context.go('/profile/edit');
                        },
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),

                  // 快速操作
                  GridView.builder(
                    physics: const NeverScrollableScrollPhysics(),
                    shrinkWrap: true,
                    gridDelegate:
                        const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 4,
                      crossAxisSpacing: 12,
                      mainAxisSpacing: 12,
                      childAspectRatio: 0.8,
                    ),
                    itemCount: _quickActions.length,
                    itemBuilder: (context, index) {
                      final action = _quickActions[index];
                      return GestureDetector(
                        onTap: () {
                          // TODO: 導航到對應頁面
                        },
                        child: Container(
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(12),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.grey.withOpacity(0.1),
                                blurRadius: 8,
                                offset: const Offset(0, 2),
                              ),
                            ],
                          ),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Container(
                                width: 40,
                                height: 40,
                                decoration: BoxDecoration(
                                  color: action['color'].withOpacity(0.1),
                                  shape: BoxShape.circle,
                                ),
                                child: Icon(
                                  action['icon'] as IconData,
                                  color: action['color'] as Color,
                                ),
                              ),
                              const SizedBox(height: 8),
                              Text(
                                action['title'] as String,
                                style: const TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w500,
                                ),
                                textAlign: TextAlign.center,
                              ),
                              const SizedBox(height: 4),
                              Text(
                                action['value'] as String,
                                style: TextStyle(
                                  fontSize: 14,
                                  fontWeight: FontWeight.bold,
                                  color: action['color'] as Color,
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ],
              ),
            ),

            // 功能選單
            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    '功能選單',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 12),
                  ListView.separated(
                    physics: const NeverScrollableScrollPhysics(),
                    shrinkWrap: true,
                    itemCount: _menuItems.length,
                    separatorBuilder: (context, index) =>
                        const Divider(height: 1),
                    itemBuilder: (context, index) {
                      final item = _menuItems[index];
                      return ListTile(
                        leading: Icon(item['icon'] as IconData),
                        title: Text(item['title'] as String),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () {
                          context.go(item['route'] as String);
                        },
                      );
                    },
                  ),
                ],
              ),
            ),

            // 系統設定
            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    '系統設定',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Container(
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(12),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.grey.withOpacity(0.1),
                          blurRadius: 8,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: Column(
                      children: [
                        // 主題模式
                        ListTile(
                          leading: const Icon(Icons.color_lens),
                          title: const Text('主題模式'),
                          trailing: Switch(
                            value: themeMode == ThemeMode.dark,
                            onChanged: (value) {
                              ref.read(themeModeProvider.notifier).state =
                                  value ? ThemeMode.dark : ThemeMode.light;
                            },
                          ),
                        ),
                        const Divider(height: 1),
                        // 語言設定
                        ListTile(
                          leading: const Icon(Icons.language),
                          title: const Text('語言'),
                          trailing: const Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text('繁體中文'),
                              Icon(Icons.chevron_right, size: 20),
                            ],
                          ),
                          onTap: () {
                            // TODO: 語言設定
                          },
                        ),
                        const Divider(height: 1),
                        // 清除快取
                        ListTile(
                          leading: const Icon(Icons.delete),
                          title: const Text('清除快取'),
                          trailing: const Text('128 MB'),
                          onTap: () {
                            _clearCache(context);
                          },
                        ),
                        const Divider(height: 1),
                        // 關於我們
                        ListTile(
                          leading: const Icon(Icons.info),
                          title: const Text('關於我們'),
                          trailing: const Icon(Icons.chevron_right),
                          onTap: () {
                            _showAboutDialog(context);
                          },
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            // 登出按鈕
            Padding(
              padding: const EdgeInsets.all(16),
              child: SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: () {
                    _logout(context);
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.red,
                    padding: const EdgeInsets.symmetric(vertical: 16),
                  ),
                  child: const Text(
                    '登出',
                    style: TextStyle(fontSize: 16),
                  ),
                ),
              ),
            ),

            // 版本資訊
            Padding(
              padding: const EdgeInsets.all(16),
              child: Text(
                '版本 1.0.0 • © 2025 Gemin 團購平台',
                style: TextStyle(
                  fontSize: 12,
                  color: Colors.grey[600],
                ),
                textAlign: TextAlign.center,
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _clearCache(BuildContext context) {
    showDialog(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text('清除快取'),
          content: const Text('確定要清除應用程式快取嗎？這可能會影響應用程式效能。'),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('取消'),
            ),
            TextButton(
              onPressed: () {
                // TODO: 實作清除快取邏輯
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('快取已清除'),
                    backgroundColor: Colors.green,
                  ),
                );
                Navigator.pop(context);
              },
              child: const Text('確定'),
            ),
          ],
        );
      },
    );
  }

  void _showAboutDialog(BuildContext context) {
    showDialog(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text('關於我們'),
          content: const SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  'Gemin 團購平台',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                SizedBox(height: 12),
                Text(
                  '版本: 1.0.0',
                  style: TextStyle(fontSize: 14),
                ),
                SizedBox(height: 8),
                Text(
                  'Gemin 團購平台是一個整合 B2B 供應商與 B2C 消費者的三層式團購生態系統。'
                  '我們致力於為消費者提供優質、實惠的商品，同時幫助團購主建立穩定的供應鏈。',
                  style: TextStyle(fontSize: 14),
                ),
                SizedBox(height: 12),
                Text(
                  '主要功能:',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                SizedBox(height: 4),
                Text('• 5km 範圍內商品搜尋'),
                Text('• 階梯定價與團購優惠'),
                Text('• QR Code 取貨系統'),
                Text('• 購物金與差價退回'),
                Text('• 三層式供應鏈管理'),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('關閉'),
            ),
          ],
        );
      },
    );
  }

  void _logout(BuildContext context) {
    showDialog(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text('登出'),
          content: const Text('確定要登出嗎？'),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('取消'),
            ),
            TextButton(
              onPressed: () {
                // 更新認證狀態
                ref.read(authProvider.notifier).state = const AuthState(
                  isAuthenticated: false,
                  userId: null,
                  userType: null,
                  token: null,
                );

                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('已登出'),
                    backgroundColor: Colors.green,
                  ),
                );

                Navigator.pop(context);
                context.go('/login');
              },
              child: const Text('確定登出', style: TextStyle(color: Colors.red)),
            ),
          ],
        );
      },
    );
  }
}
