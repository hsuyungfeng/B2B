import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import '../../../../../core/providers/core_providers.dart';
import '../../providers/profile_provider.dart';

/// 供應商個人資料頁面
class ProfilePage extends ConsumerStatefulWidget {
  const ProfilePage({super.key});

  @override
  ConsumerState<ProfilePage> createState() => _ProfilePageState();
}

class _ProfilePageState extends ConsumerState<ProfilePage> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _phoneController = TextEditingController();
  final _companyNameController = TextEditingController();
  final _taxIdController = TextEditingController();
  final _addressController = TextEditingController();
  final _contactPersonController = TextEditingController();
  final _businessTypeController = TextEditingController();

  @override
  void dispose() {
    _nameController.dispose();
    _phoneController.dispose();
    _companyNameController.dispose();
    _taxIdController.dispose();
    _addressController.dispose();
    _contactPersonController.dispose();
    _businessTypeController.dispose();
    super.dispose();
  }

  void _loadProfileData(SupplierProfile? profile) {
    if (profile != null) {
      _nameController.text = profile.name;
      _phoneController.text = profile.phone ?? '';
      _companyNameController.text = profile.companyName ?? '';
      _taxIdController.text = profile.taxId ?? '';
      _addressController.text = profile.address ?? '';
      _contactPersonController.text = profile.contactPerson ?? '';
      _businessTypeController.text = profile.businessType ?? '';
    }
  }

  @override
  Widget build(BuildContext context) {
    final profileAsync = ref.watch(supplierProfileProvider);
    final statsAsync = ref.watch(supplierStatsProvider);
    final updateAsync = ref.watch(profileUpdateProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('個人資料'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () {
              ref.invalidate(supplierProfileProvider);
              ref.invalidate(supplierStatsProvider);
            },
          ),
        ],
      ),
      body: profileAsync.when(
        data: (profile) {
          if (profile == null) {
            return const Center(child: Text('請先登入'));
          }

          // 載入資料到控制器
          WidgetsBinding.instance.addPostFrameCallback((_) {
            _loadProfileData(profile);
          });

          return SingleChildScrollView(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // 基本資訊卡片
                _buildBasicInfoCard(profile),
                const SizedBox(height: 16),
                // 統計數據卡片
                _buildStatsCard(statsAsync),
                const SizedBox(height: 16),
                // 個人資料表單
                _buildProfileForm(profile, updateAsync),
              ],
            ),
          );
        },
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, stack) => Center(
          child: Text('載入失敗: $error'),
        ),
      ),
    );
  }

  Widget _buildBasicInfoCard(SupplierProfile profile) {
    return Card(
      elevation: 4,
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                CircleAvatar(
                  radius: 40,
                  backgroundColor: Colors.grey.shade200,
                  backgroundImage: profile.avatarUrl != null
                      ? NetworkImage(profile.avatarUrl!)
                      : null,
                  child: profile.avatarUrl == null
                      ? const Icon(Icons.person, size: 40, color: Colors.grey)
                      : null,
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        profile.name,
                        style: const TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        profile.email,
                        style: const TextStyle(color: Colors.grey),
                      ),
                      if (profile.companyName != null)
                        Padding(
                          padding: const EdgeInsets.only(top: 4.0),
                          child: Text(
                            profile.companyName!,
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            _buildInfoRow(
                '註冊時間', DateFormat('yyyy/MM/dd').format(profile.created)),
            _buildInfoRow(
                '最後更新', DateFormat('yyyy/MM/dd HH:mm').format(profile.updated)),
            if (profile.contactPerson != null)
              _buildInfoRow('聯絡人', profile.contactPerson!),
            if (profile.businessType != null)
              _buildInfoRow('業務類型', profile.businessType!),
          ],
        ),
      ),
    );
  }

  Widget _buildInfoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4.0),
      child: Row(
        children: [
          SizedBox(
            width: 80,
            child: Text(
              label,
              style: const TextStyle(color: Colors.grey),
            ),
          ),
          Expanded(child: Text(value)),
        ],
      ),
    );
  }

  Widget _buildStatsCard(AsyncValue<SupplierStats> statsAsync) {
    return Card(
      elevation: 4,
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: statsAsync.when(
          data: (stats) {
            final currencyFormat = NumberFormat.currency(
              locale: 'zh_TW',
              symbol: 'NT\$',
              decimalDigits: 0,
            );

            return Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  '業務統計',
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    _buildStatItem(
                        '商品總數', '${stats.totalProducts}', Colors.blue),
                    _buildStatItem(
                        '銷售中', '${stats.activeProducts}', Colors.green),
                  ],
                ),
                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    _buildStatItem(
                        '訂單總數', '${stats.totalOrders}', Colors.orange),
                    _buildStatItem(
                        '進行中', '${stats.activeOrders}', Colors.purple),
                  ],
                ),
                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    _buildStatItem('總營收',
                        currencyFormat.format(stats.totalRevenue), Colors.teal),
                    _buildStatItem('待繳費',
                        currencyFormat.format(stats.pendingFees), Colors.red),
                  ],
                ),
              ],
            );
          },
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (error, stack) => Center(
            child: Text('載入失敗: $error'),
          ),
        ),
      ),
    );
  }

  Widget _buildStatItem(String title, String value, Color color) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: const TextStyle(color: Colors.grey, fontSize: 14),
        ),
        const SizedBox(height: 4),
        Text(
          value,
          style: TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.bold,
            color: color,
          ),
        ),
      ],
    );
  }

  Widget _buildProfileForm(
      SupplierProfile profile, AsyncValue<void> updateAsync) {
    return Card(
      elevation: 4,
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                '編輯個人資料',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(height: 16),
              _buildTextField(
                controller: _nameController,
                label: '姓名',
                icon: Icons.person,
                required: true,
              ),
              const SizedBox(height: 12),
              _buildTextField(
                controller: _phoneController,
                label: '電話',
                icon: Icons.phone,
              ),
              const SizedBox(height: 12),
              _buildTextField(
                controller: _companyNameController,
                label: '公司名稱',
                icon: Icons.business,
              ),
              const SizedBox(height: 12),
              _buildTextField(
                controller: _taxIdController,
                label: '統一編號',
                icon: Icons.numbers,
              ),
              const SizedBox(height: 12),
              _buildTextField(
                controller: _addressController,
                label: '地址',
                icon: Icons.location_on,
                maxLines: 2,
              ),
              const SizedBox(height: 12),
              _buildTextField(
                controller: _contactPersonController,
                label: '聯絡人',
                icon: Icons.contact_page,
              ),
              const SizedBox(height: 12),
              _buildTextField(
                controller: _businessTypeController,
                label: '業務類型',
                icon: Icons.category,
              ),
              const SizedBox(height: 24),
              updateAsync.when(
                data: (_) => _buildSaveButton(profile),
                loading: () => const Center(child: CircularProgressIndicator()),
                error: (error, stack) => Column(
                  children: [
                    Text(
                      '更新失敗: $error',
                      style: const TextStyle(color: Colors.red),
                    ),
                    const SizedBox(height: 16),
                    _buildSaveButton(profile),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildTextField({
    required TextEditingController controller,
    required String label,
    required IconData icon,
    bool required = false,
    int maxLines = 1,
  }) {
    return TextFormField(
      controller: controller,
      decoration: InputDecoration(
        labelText: '$label${required ? ' *' : ''}',
        prefixIcon: Icon(icon),
        border: const OutlineInputBorder(),
      ),
      maxLines: maxLines,
      validator: (value) {
        if (required && (value == null || value.isEmpty)) {
          return '請輸入$label';
        }
        return null;
      },
    );
  }

  Widget _buildSaveButton(SupplierProfile profile) {
    return SizedBox(
      width: double.infinity,
      child: ElevatedButton(
        style: ElevatedButton.styleFrom(
          padding: const EdgeInsets.symmetric(vertical: 16),
        ),
        onPressed: () async {
          if (_formKey.currentState!.validate()) {
            try {
              final updatedProfile = SupplierProfile(
                id: profile.id,
                created: profile.created,
                updated: profile.updated,
                email: profile.email,
                name: _nameController.text.trim(),
                phone: _phoneController.text.trim().isNotEmpty
                    ? _phoneController.text.trim()
                    : null,
                companyName: _companyNameController.text.trim().isNotEmpty
                    ? _companyNameController.text.trim()
                    : null,
                taxId: _taxIdController.text.trim().isNotEmpty
                    ? _taxIdController.text.trim()
                    : null,
                address: _addressController.text.trim().isNotEmpty
                    ? _addressController.text.trim()
                    : null,
                contactPerson: _contactPersonController.text.trim().isNotEmpty
                    ? _contactPersonController.text.trim()
                    : null,
                businessType: _businessTypeController.text.trim().isNotEmpty
                    ? _businessTypeController.text.trim()
                    : null,
                avatarUrl: profile.avatarUrl,
                settings: profile.settings,
              );

              await ref
                  .read(profileUpdateProvider.notifier)
                  .updateProfile(updatedProfile);

              if (!mounted) return;
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('個人資料已更新'),
                  backgroundColor: Colors.green,
                ),
              );
            } catch (e) {
              if (!mounted) return;
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text('更新失敗: $e'),
                  backgroundColor: Colors.red,
                ),
              );
            }
          }
        },
        child: const Text(
          '儲存變更',
          style: TextStyle(fontSize: 16),
        ),
      ),
    );
  }
}
