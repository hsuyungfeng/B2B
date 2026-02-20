import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:shared_lib/shared_lib.dart';
import '../../providers/auth_provider.dart';

class RegisterPage extends ConsumerStatefulWidget {
  const RegisterPage({super.key});

  @override
  ConsumerState<RegisterPage> createState() => _RegisterPageState();
}

class _RegisterPageState extends ConsumerState<RegisterPage> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();
  final _areaController = TextEditingController();
  final _addressController = TextEditingController();

  bool _obscurePassword = true;
  bool _obscureConfirmPassword = true;

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _passwordController.dispose();
    _confirmPasswordController.dispose();
    _areaController.dispose();
    _addressController.dispose();
    super.dispose();
  }

  void _handleRegister() {
    if (_formKey.currentState!.validate()) {
      if (_passwordController.text != _confirmPasswordController.text) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('密碼與確認密碼不一致')),
        );
        return;
      }

      final data = {
        'email': _emailController.text,
        'password': _passwordController.text,
        'passwordConfirm': _confirmPasswordController.text,
        'name': _nameController.text,
        'phone': _phoneController.text,
        'area': _areaController.text,
        'address': _addressController.text,
        'latitude': 25.0330, // 預設台北座標
        'longitude': 121.5654,
        'radius_km': 5.0,
        'rating': 5.0,
        'status': 'pending', // 等待審核
      };

      ref.read(authProvider.notifier).register(data);
    }
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authProvider);

    ref.listen<AuthState>(authProvider, (previous, next) {
      if (next.error != null) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(next.error!)),
        );
      }
      if (next.isAuthenticated) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('註冊成功！請等待管理員審核')),
        );
        context.go('/dashboard');
      }
    });

    return Scaffold(
      appBar: AppBar(
        title: const Text('申請成為團購主'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const SizedBox(height: 20),
              const Icon(Icons.storefront_outlined,
                  size: 80, color: Colors.green),
              const SizedBox(height: 16),
              const Text(
                '申請成為團購主',
                style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 8),
              const Text(
                '填寫以下資訊申請成為團購主，審核通過後即可開始經營',
                style: TextStyle(color: Colors.grey),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 32),

              // 基本資訊
              const Text(
                '基本資訊',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 16),

              TextFormField(
                controller: _nameController,
                decoration: const InputDecoration(
                  labelText: '姓名',
                  prefixIcon: Icon(Icons.person),
                  hintText: '請輸入您的真實姓名',
                ),
                validator: (value) =>
                    Validators.required(value, message: '請輸入姓名'),
              ),
              const SizedBox(height: 16),

              TextFormField(
                controller: _emailController,
                keyboardType: TextInputType.emailAddress,
                decoration: const InputDecoration(
                  labelText: 'Email',
                  prefixIcon: Icon(Icons.email),
                  hintText: 'example@email.com',
                ),
                validator: Validators.email,
              ),
              const SizedBox(height: 16),

              TextFormField(
                controller: _phoneController,
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(
                  labelText: '手機號碼',
                  prefixIcon: Icon(Icons.phone),
                  hintText: '0912-345-678',
                ),
                validator: Validators.phone,
              ),
              const SizedBox(height: 16),

              // 密碼
              const Text(
                '設定密碼',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 16),

              TextFormField(
                controller: _passwordController,
                obscureText: _obscurePassword,
                decoration: InputDecoration(
                  labelText: '密碼',
                  prefixIcon: const Icon(Icons.lock),
                  suffixIcon: IconButton(
                    icon: Icon(
                      _obscurePassword
                          ? Icons.visibility
                          : Icons.visibility_off,
                    ),
                    onPressed: () {
                      setState(() => _obscurePassword = !_obscurePassword);
                    },
                  ),
                  hintText: '至少8個字元',
                ),
                validator: Validators.password,
              ),
              const SizedBox(height: 16),

              TextFormField(
                controller: _confirmPasswordController,
                obscureText: _obscureConfirmPassword,
                decoration: InputDecoration(
                  labelText: '確認密碼',
                  prefixIcon: const Icon(Icons.lock_outline),
                  suffixIcon: IconButton(
                    icon: Icon(
                      _obscureConfirmPassword
                          ? Icons.visibility
                          : Icons.visibility_off,
                    ),
                    onPressed: () {
                      setState(() =>
                          _obscureConfirmPassword = !_obscureConfirmPassword);
                    },
                  ),
                ),
                validator: (value) =>
                    Validators.required(value, message: '請輸入確認密碼'),
              ),
              const SizedBox(height: 16),

              // 區域資訊
              const Text(
                '經營區域',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 16),

              TextFormField(
                controller: _areaController,
                decoration: const InputDecoration(
                  labelText: '經營區域',
                  prefixIcon: Icon(Icons.location_on),
                  hintText: '例如：台北市大安區',
                ),
                validator: (value) =>
                    Validators.required(value, message: '請輸入經營區域'),
              ),
              const SizedBox(height: 16),

              TextFormField(
                controller: _addressController,
                decoration: const InputDecoration(
                  labelText: '詳細地址',
                  prefixIcon: Icon(Icons.home),
                  hintText: '請輸入詳細地址',
                ),
                validator: (value) =>
                    Validators.required(value, message: '請輸入詳細地址'),
              ),
              const SizedBox(height: 32),

              // 註冊按鈕
              ElevatedButton(
                onPressed: authState.isLoading ? null : _handleRegister,
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  backgroundColor: Colors.green,
                ),
                child: authState.isLoading
                    ? const SizedBox(
                        height: 20,
                        width: 20,
                        child: CircularProgressIndicator(
                            strokeWidth: 2, color: Colors.white),
                      )
                    : const Text('提交申請', style: TextStyle(color: Colors.white)),
              ),
              const SizedBox(height: 16),

              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Text('已有帳號？'),
                  TextButton(
                    onPressed: () => context.go('/login'),
                    child: const Text('立即登入'),
                  ),
                ],
              ),
              const SizedBox(height: 32),

              // 團購主權益說明
              const Divider(),
              const SizedBox(height: 16),
              const Text(
                '成為團購主的權益：',
                style: TextStyle(fontWeight: FontWeight.bold),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 8),
              const Text(
                '• 直接向供應商進貨，享受批發價格\n'
                '• 自訂零售價格，賺取利潤\n'
                '• 管理您的團購社區\n'
                '• 設定自取點，方便消費者取貨\n'
                '• 獲得平台行銷支援\n'
                '• 參與平台促銷活動',
                style: TextStyle(color: Colors.grey),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 8),
              const Text(
                '注意：申請後需經平台審核，審核通過後即可開始經營。',
                style: TextStyle(color: Colors.orange, fontSize: 12),
                textAlign: TextAlign.center,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
