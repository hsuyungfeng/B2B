import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/models/user.dart';
import '../../../../core/providers/auth_provider.dart';

class RegisterPage extends ConsumerStatefulWidget {
  const RegisterPage({super.key});

  @override
  ConsumerState<RegisterPage> createState() => _RegisterPageState();
}

class _RegisterPageState extends ConsumerState<RegisterPage> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();
  final _nameController = TextEditingController();
  final _phoneController = TextEditingController();

  UserRole _selectedRole = UserRole.consumer;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    _confirmPasswordController.dispose();
    _nameController.dispose();
    _phoneController.dispose();
    super.dispose();
  }

  Future<void> _handleRegister() async {
    if (_formKey.currentState!.validate()) {
      try {
        await ref
            .read(authProvider.notifier)
            .register(
              email: _emailController.text.trim(),
              password: _passwordController.text,
              role: _selectedRole.value,
              name: _nameController.text.trim(),
              phone: _phoneController.text.trim().isNotEmpty
                  ? _phoneController.text.trim()
                  : null,
            );

        // 註冊成功，自動登入後導航到角色選擇或首頁
        if (mounted) {
          context.go('/role-selector');
        }
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('註冊失敗: $e'), backgroundColor: Colors.red),
          );
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('註冊'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () {
            context.go('/login');
          },
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16.0),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // 標題
              const Text(
                '建立新帳戶',
                style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 8),
              const Text(
                '請填寫以下資訊以建立您的帳戶',
                style: TextStyle(fontSize: 16, color: Colors.grey),
              ),
              const SizedBox(height: 32),

              // 姓名
              TextFormField(
                controller: _nameController,
                decoration: const InputDecoration(
                  labelText: '姓名',
                  prefixIcon: Icon(Icons.person),
                  border: OutlineInputBorder(),
                ),
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return '請輸入姓名';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),

              // 電子郵件
              TextFormField(
                controller: _emailController,
                decoration: const InputDecoration(
                  labelText: '電子郵件',
                  prefixIcon: Icon(Icons.email),
                  border: OutlineInputBorder(),
                ),
                keyboardType: TextInputType.emailAddress,
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return '請輸入電子郵件';
                  }
                  if (!value.contains('@')) {
                    return '請輸入有效的電子郵件';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),

              // 電話 (選填)
              TextFormField(
                controller: _phoneController,
                decoration: const InputDecoration(
                  labelText: '電話 (選填)',
                  prefixIcon: Icon(Icons.phone),
                  border: OutlineInputBorder(),
                ),
                keyboardType: TextInputType.phone,
              ),
              const SizedBox(height: 16),

              // 密碼
              TextFormField(
                controller: _passwordController,
                decoration: const InputDecoration(
                  labelText: '密碼',
                  prefixIcon: Icon(Icons.lock),
                  border: OutlineInputBorder(),
                ),
                obscureText: true,
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return '請輸入密碼';
                  }
                  if (value.length < 6) {
                    return '密碼至少需要 6 個字元';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),

              // 確認密碼
              TextFormField(
                controller: _confirmPasswordController,
                decoration: const InputDecoration(
                  labelText: '確認密碼',
                  prefixIcon: Icon(Icons.lock_outline),
                  border: OutlineInputBorder(),
                ),
                obscureText: true,
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return '請再次輸入密碼';
                  }
                  if (value != _passwordController.text) {
                    return '密碼不一致';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 24),

              // 角色選擇
              const Text(
                '選擇角色',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                children: UserRole.values.map((role) {
                  final isSelected = _selectedRole == role;
                  return ChoiceChip(
                    label: Text(_getRoleDisplayName(role)),
                    selected: isSelected,
                    onSelected: (selected) {
                      if (selected) {
                        setState(() {
                          _selectedRole = role;
                        });
                      }
                    },
                  );
                }).toList(),
              ),
              const SizedBox(height: 8),
              Text(
                _getRoleDescription(_selectedRole),
                style: const TextStyle(fontSize: 14, color: Colors.grey),
              ),
              const SizedBox(height: 32),

              // 註冊按鈕
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: authState.isLoading ? null : _handleRegister,
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                  ),
                  child: authState.isLoading
                      ? const SizedBox(
                          height: 20,
                          width: 20,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            valueColor: AlwaysStoppedAnimation(Colors.white),
                          ),
                        )
                      : const Text('註冊', style: TextStyle(fontSize: 16)),
                ),
              ),
              const SizedBox(height: 16),

              // 錯誤訊息
              if (authState.error != null)
                Text(
                  authState.error!,
                  style: const TextStyle(color: Colors.red, fontSize: 14),
                ),

              const SizedBox(height: 24),

              // 登入連結
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Text('已經有帳戶？'),
                  TextButton(
                    onPressed: () {
                      context.go('/login');
                    },
                    child: const Text('登入'),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  // 取得角色顯示名稱
  String _getRoleDisplayName(UserRole role) {
    switch (role) {
      case UserRole.consumer:
        return '消費者';
      case UserRole.leader:
        return '團購主';
      case UserRole.supplier:
        return '供應商';
      case UserRole.superAdmin:
        return '管理員';
    }
  }

  // 取得角色描述
  String _getRoleDescription(UserRole role) {
    switch (role) {
      case UserRole.consumer:
        return '購買團購商品，享受優惠價格';
      case UserRole.leader:
        return '組織團購，向供應商採購商品並銷售給消費者';
      case UserRole.supplier:
        return '提供商品給團購主，擴大銷售渠道';
      case UserRole.superAdmin:
        return '管理平台，監控系統運作';
    }
  }
}
