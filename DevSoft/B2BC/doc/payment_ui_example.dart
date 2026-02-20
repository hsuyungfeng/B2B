import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pocketbase/pocketbase.dart';

import '../shared_lib/lib/services/payment_service.dart';
import '../shared_lib/lib/services/bonus_service.dart';
import '../shared_lib/lib/services/pb_service.dart';

/// 支付UI示例 - 展示支付方式選擇、購物金餘額顯示、帳單查詢
/// 此檔案為參考範例，可整合到現有訂單確認頁面
class PaymentUIExample extends ConsumerStatefulWidget {
  final String orderId;
  final String orderType;
  final String userId;
  final String userType;
  final double orderAmount;

  const PaymentUIExample({
    super.key,
    required this.orderId,
    required this.orderType,
    required this.userId,
    required this.userType,
    required this.orderAmount,
  });

  @override
  ConsumerState<PaymentUIExample> createState() => _PaymentUIExampleState();
}

class _PaymentUIExampleState extends ConsumerState<PaymentUIExample> {
  PaymentMethod _selectedPaymentMethod = PaymentMethod.cash;
  bool _useBonus = false;
  double _bonusAmount = 0.0;
  double _availableBonus = 0.0;
  bool _loading = true;

  late PaymentService _paymentService;
  late BonusService _bonusService;

  @override
  void initState() {
    super.initState();
    _initializeServices();
    _loadBonusBalance();
  }

  void _initializeServices() {
    // 初始化服務（實際使用時應透過Provider注入）
    final pb = PocketBase('http://localhost:8090');
    final pbService = PbService(pb);
    _paymentService = PaymentService(pbService);
    _bonusService = BonusService(pbService);
  }

  Future<void> _loadBonusBalance() async {
    setState(() => _loading = true);
    try {
      _availableBonus = await _bonusService.getCurrentBalance(
        widget.userId,
        widget.userType,
      );
      // 自動設置可使用的購物金（不超過訂單金額）
      _bonusAmount = _availableBonus > widget.orderAmount
          ? widget.orderAmount
          : _availableBonus;
    } catch (e) {
      print('載入購物金餘額失敗: $e');
    } finally {
      setState(() => _loading = false);
    }
  }

  /// 計算最終支付金額
  double get _finalAmount {
    if (_useBonus) {
      final amountAfterBonus = widget.orderAmount - _bonusAmount;
      return amountAfterBonus > 0 ? amountAfterBonus : 0;
    }
    return widget.orderAmount;
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // 購物金使用區塊
        _buildBonusSection(),
        const SizedBox(height: 24),
        // 支付方式選擇
        _buildPaymentMethodSection(),
        const SizedBox(height: 24),
        // 金額總結
        _buildAmountSummary(),
        const SizedBox(height: 32),
        // 支付按鈕
        _buildPaymentButton(),
      ],
    );
  }

  Widget _buildBonusSection() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.blue[50],
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.blue[200]!),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(Icons.account_balance_wallet, color: Colors.blue),
              const SizedBox(width: 8),
              const Text(
                '購物金',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: Colors.blue,
                ),
              ),
              const Spacer(),
              if (_loading)
                const SizedBox(
                  width: 20,
                  height: 20,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              else
                Text(
                  '餘額: NT\$${_availableBonus.toStringAsFixed(0)}',
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                  ),
                ),
            ],
          ),
          const SizedBox(height: 12),
          CheckboxListTile(
            value: _useBonus,
            onChanged: (value) {
              setState(() => _useBonus = value ?? false);
            },
            title: const Text('使用購物金折抵'),
            subtitle: _availableBonus > 0
                ? Text('最多可使用 NT\$${_bonusAmount.toStringAsFixed(0)}')
                : const Text('購物金餘額不足'),
            secondary: const Icon(Icons.discount),
            controlAffinity: ListTileControlAffinity.leading,
          ),
          if (_useBonus && _availableBonus > 0) ...[
            const SizedBox(height: 12),
            Slider(
              value: _bonusAmount,
              min: 0,
              max: _availableBonus > widget.orderAmount
                  ? widget.orderAmount
                  : _availableBonus,
              divisions: 10,
              label: 'NT\$${_bonusAmount.toStringAsFixed(0)}',
              onChanged: (value) {
                setState(() => _bonusAmount = value);
              },
            ),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                TextButton(
                  onPressed: () {
                    setState(() => _bonusAmount = 0);
                  },
                  child: const Text('不使用'),
                ),
                TextButton(
                  onPressed: () {
                    setState(() {
                      _bonusAmount = _availableBonus > widget.orderAmount
                          ? widget.orderAmount
                          : _availableBonus;
                    });
                  },
                  child: const Text('全額使用'),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildPaymentMethodSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          '支付方式',
          style: TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.bold,
          ),
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: PaymentMethod.values.map((method) {
            final isSelected = _selectedPaymentMethod == method;
            return ChoiceChip(
              label: Text(method.displayName),
              selected: isSelected,
              onSelected: (selected) {
                if (selected) {
                  setState(() => _selectedPaymentMethod = method);
                }
              },
              selectedColor: Colors.blue[100],
              avatar: _getPaymentMethodIcon(method),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            );
          }).toList(),
        ),
        const SizedBox(height: 12),
        if (_selectedPaymentMethod == PaymentMethod.ecpay)
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Colors.green[50],
              borderRadius: BorderRadius.circular(8),
            ),
            child: const Row(
              children: [
                Icon(Icons.info, color: Colors.green),
                SizedBox(width: 8),
                Expanded(
                  child: Text(
                    '綠界支付支援信用卡、ATM轉帳、超商代碼等多種支付方式',
                    style: TextStyle(fontSize: 14),
                  ),
                ),
              ],
            ),
          ),
        if (_selectedPaymentMethod == PaymentMethod.cash)
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Colors.orange[50],
              borderRadius: BorderRadius.circular(8),
            ),
            child: const Row(
              children: [
                Icon(Icons.info, color: Colors.orange),
                SizedBox(width: 8),
                Expanded(
                  child: Text(
                    '貨到付款：取貨時支付現金給團購主',
                    style: TextStyle(fontSize: 14),
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }

  Widget _buildAmountSummary() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.grey[50],
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.grey[300]!),
      ),
      child: Column(
        children: [
          _buildAmountRow('訂單金額', widget.orderAmount),
          if (_useBonus) _buildAmountRow('購物金折抵', -_bonusAmount),
          const Divider(height: 20),
          _buildAmountRow(
            '應付金額',
            _finalAmount,
            isTotal: true,
          ),
        ],
      ),
    );
  }

  Widget _buildAmountRow(String label, double amount, {bool isTotal = false}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: isTotal ? 18 : 16,
              fontWeight: isTotal ? FontWeight.bold : FontWeight.normal,
            ),
          ),
          Text(
            'NT\$${amount.toStringAsFixed(0)}',
            style: TextStyle(
              fontSize: isTotal ? 20 : 16,
              fontWeight: isTotal ? FontWeight.bold : FontWeight.normal,
              color: isTotal
                  ? Colors.red
                  : amount < 0
                      ? Colors.green
                      : Colors.black,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPaymentButton() {
    return SizedBox(
      width: double.infinity,
      child: ElevatedButton(
        onPressed: _finalAmount <= 0 ? null : _processPayment,
        style: ElevatedButton.styleFrom(
          padding: const EdgeInsets.symmetric(vertical: 18),
          backgroundColor: Colors.green,
          disabledBackgroundColor: Colors.grey[300],
        ),
        child: _finalAmount <= 0
            ? const Text(
                '無需支付 (購物金全額折抵)',
                style: TextStyle(fontSize: 18, color: Colors.black),
              )
            : Text(
                '支付 NT\$${_finalAmount.toStringAsFixed(0)}',
                style: const TextStyle(fontSize: 18),
              ),
      ),
    );
  }

  Future<void> _processPayment() async {
    // 顯示載入中
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (context) => const AlertDialog(
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            CircularProgressIndicator(),
            SizedBox(height: 16),
            Text('處理支付中...'),
          ],
        ),
      ),
    );

    try {
      // 1. 如果有使用購物金，記錄購物金消費
      if (_useBonus && _bonusAmount > 0) {
        await _bonusService.recordBonusPayment(
          userId: widget.userId,
          userType: widget.userType,
          amount: _bonusAmount,
          orderId: widget.orderId,
          orderType: widget.orderType,
        );
      }

      // 2. 創建支付記錄（如果還有應付金額）
      if (_finalAmount > 0) {
        await _paymentService.createPaymentRecord(
          orderId: widget.orderId,
          orderType: widget.orderType,
          userId: widget.userId,
          userType: widget.userType,
          amount: _finalAmount,
          paymentMethod: _selectedPaymentMethod,
          notes: _useBonus
              ? '使用購物金折抵 NT\$${_bonusAmount.toStringAsFixed(0)}'
              : null,
        );

        // 3. 如果是第三方支付，導向支付頁面
        if (_selectedPaymentMethod == PaymentMethod.ecpay) {
          // 這裡應導向綠界支付頁面
          _showECPayDialog();
          return;
        }
      }

      // 4. 支付成功
      Navigator.of(context).pop(); // 關閉載入對話框
      _showSuccessDialog();
    } catch (e) {
      Navigator.of(context).pop(); // 關閉載入對話框
      _showErrorDialog('支付失敗: $e');
    }
  }

  void _showECPayDialog() {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('綠界支付'),
        content: const Text('即將導向綠界支付頁面，請完成支付後返回。'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: const Text('取消'),
          ),
          TextButton(
            onPressed: () {
              Navigator.of(context).pop();
              // 實際應導向綠界支付URL
              _showSuccessDialog();
            },
            child: const Text('前往支付'),
          ),
        ],
      ),
    );
  }

  void _showSuccessDialog() {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('支付成功'),
        content: const Text('您的訂單已成功支付，請等待團購主確認。'),
        actions: [
          TextButton(
            onPressed: () {
              Navigator.of(context).pop();
              // 導向訂單詳情頁面
            },
            child: const Text('查看訂單'),
          ),
        ],
      ),
    );
  }

  void _showErrorDialog(String message) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('支付失敗'),
        content: Text(message),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: const Text('確定'),
          ),
        ],
      ),
    );
  }

  Icon? _getPaymentMethodIcon(PaymentMethod method) {
    switch (method) {
      case PaymentMethod.cash:
        return const Icon(Icons.money, size: 18);
      case PaymentMethod.transfer:
        return const Icon(Icons.account_balance, size: 18);
      case PaymentMethod.ecpay:
        return const Icon(Icons.payment, size: 18);
      case PaymentMethod.linepay:
        return const Icon(Icons.tag_faces, size: 18); // LINE 圖標替代
      case PaymentMethod.applepay:
        return const Icon(Icons.apple, size: 18);
      case PaymentMethod.googlepay:
        return const Icon(Icons.android, size: 18);
      case PaymentMethod.creditCard:
        return const Icon(Icons.credit_card, size: 18);
      default:
        return const Icon(Icons.payment, size: 18);
    }
  }
}

/// 帳單查詢UI示例
class BillingQueryExample extends ConsumerWidget {
  const BillingQueryExample({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('帳單查詢'),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: ListTile(
              leading: const Icon(Icons.receipt, color: Colors.blue),
              title: const Text('本月服務費'),
              subtitle: const Text('NT\$1,200.00'),
              trailing: const Chip(
                label: Text('待支付'),
                backgroundColor: Colors.orange,
              ),
              onTap: () {
                // 導向帳單詳情
              },
            ),
          ),
          Card(
            child: ListTile(
              leading: const Icon(Icons.receipt, color: Colors.green),
              title: const Text('上月服務費'),
              subtitle: const Text('NT\$980.50'),
              trailing: const Chip(
                label: Text('已支付'),
                backgroundColor: Colors.green,
              ),
              onTap: () {
                // 導向帳單詳情
              },
            ),
          ),
          Card(
            child: ListTile(
              leading: const Icon(Icons.history, color: Colors.grey),
              title: const Text('歷史帳單記錄'),
              subtitle: const Text('查看過往所有帳單'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () {
                // 導向歷史帳單頁面
              },
            ),
          ),
          const SizedBox(height: 24),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.blue[50],
              borderRadius: BorderRadius.circular(12),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  '帳單說明',
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 8),
                const Text(
                  '• 平台服務費每月1日結算\n'
                  '• 繳費期限為每月15日\n'
                  '• 逾期未繳將暫停上架權限\n'
                  '• 支付方式：轉帳、綠界支付',
                  style: TextStyle(fontSize: 14),
                ),
                const SizedBox(height: 16),
                ElevatedButton(
                  onPressed: () {
                    // 導向支付帳單頁面
                  },
                  child: const Text('前往繳費'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
