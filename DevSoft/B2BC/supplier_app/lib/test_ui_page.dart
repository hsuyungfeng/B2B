import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'core/providers/core_providers.dart';

class TestUIPage extends ConsumerWidget {
  const TestUIPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('供應商端 UI 測試'),
      ),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'UI 元件測試',
              style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 24),

            // 按鈕測試
            ElevatedButton(
              onPressed: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('按鈕點擊測試成功')),
                );
              },
              child: const Text('測試按鈕'),
            ),
            const SizedBox(height: 16),

            // 文字輸入測試
            TextField(
              decoration: const InputDecoration(
                labelText: '測試文字輸入',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 16),

            // 卡片測試
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      '測試卡片',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 8),
                    const Text('這是卡片的內容區域'),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        ElevatedButton(
                          onPressed: () {
                            context.push('/supplier/products');
                          },
                          child: const Text('前往商品列表'),
                        ),
                        const SizedBox(width: 8),
                        OutlinedButton(
                          onPressed: () {
                            context.push('/supplier/dashboard');
                          },
                          child: const Text('前往儀表板'),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),

            // 狀態測試
            const Text(
              'Provider 狀態測試',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            Consumer(
              builder: (context, ref, child) {
                final isAuthenticated =
                    ref.watch(supplierIsAuthenticatedProvider);
                final isLoading = ref.watch(supplierIsLoadingProvider);

                return Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('認證狀態: ${isAuthenticated ? "已認證" : "未認證"}'),
                    Text('載入狀態: ${isLoading ? "載入中" : "閒置"}'),
                    const SizedBox(height: 8),
                    ElevatedButton(
                      onPressed: () {
                        // 模擬登入
                        ref.read(supplierAuthStateProvider.notifier).login(
                              'test@supplier.com',
                              'test123',
                            );
                      },
                      child: const Text('模擬登入'),
                    ),
                  ],
                );
              },
            ),

            const Spacer(),

            // 頁面導航測試
            const Text(
              '頁面導航測試',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                ElevatedButton(
                  onPressed: () => context.go('/'),
                  child: const Text('首頁'),
                ),
                ElevatedButton(
                  onPressed: () => context.go('/login'),
                  child: const Text('登入頁'),
                ),
                ElevatedButton(
                  onPressed: () => context.go('/supplier/dashboard'),
                  child: const Text('儀表板'),
                ),
                ElevatedButton(
                  onPressed: () => context.go('/supplier/products'),
                  child: const Text('商品列表'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
