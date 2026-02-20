import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

class PickupPage extends ConsumerStatefulWidget {
  final String orderId;

  const PickupPage({super.key, required this.orderId});

  @override
  ConsumerState<PickupPage> createState() => _PickupPageState();
}

class _PickupPageState extends ConsumerState<PickupPage> {
  bool _isQrCodeVisible = true;
  bool _isPickupConfirmed = false;
  String _pickupStatus = 'waiting'; // waiting, arrived, confirmed

  // 模擬訂單數據
  final Map<String, dynamic> _orderData = {
    'id': 'ORD-20250216-001',
    'productName': '優質有機蔬菜禮盒',
    'quantity': 2,
    'price': 598.0,
    'leaderName': '陽光農場團購主',
    'pickupLocation': '台北市信義區信義路五段7號',
    'pickupTime': '2025-02-20 14:00-16:00',
    'leaderPhone': '0912-345-678',
    'qrCodeData': 'PICKUP-ORD-20250216-001-USER-12345',
  };

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('取貨 QR Code'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.share),
            onPressed: _shareQrCode,
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            // 取貨狀態指示器
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: _getStatusColor().withOpacity(0.1),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: _getStatusColor().withOpacity(0.3)),
              ),
              child: Row(
                children: [
                  Icon(_getStatusIcon(), color: _getStatusColor()),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _getStatusText(),
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                            color: _getStatusColor(),
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          _getStatusDescription(),
                          style: TextStyle(
                            fontSize: 14,
                            color: Colors.grey[600],
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),

            // QR Code 區域
            Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                boxShadow: [
                  BoxShadow(
                    color: Colors.grey.withOpacity(0.2),
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Column(
                children: [
                  Column(
                    children: [
                      Container(
                        width: 250,
                        height: 250,
                        decoration: BoxDecoration(
                          color: Colors.grey[200],
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: Colors.blue, width: 2),
                        ),
                        child: Center(
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              const Icon(
                                Icons.qr_code_scanner,
                                size: 80,
                                color: Colors.blue,
                              ),
                              const SizedBox(height: 16),
                              Text(
                                '取貨碼',
                                style: const TextStyle(
                                  fontSize: 18,
                                  fontWeight: FontWeight.bold,
                                  color: Colors.blue,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: Colors.grey[100],
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          _orderData['qrCodeData'],
                          style: const TextStyle(
                            fontSize: 16,
                            color: Colors.black,
                            fontFamily: 'monospace',
                            fontWeight: FontWeight.bold,
                          ),
                          textAlign: TextAlign.center,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 24),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      IconButton(
                        icon: Icon(
                          _isQrCodeVisible
                              ? Icons.visibility_off
                              : Icons.visibility,
                          color: Colors.blue,
                        ),
                        onPressed: () {
                          setState(() {
                            _isQrCodeVisible = !_isQrCodeVisible;
                          });
                        },
                      ),
                      const SizedBox(width: 20),
                      IconButton(
                        icon: const Icon(Icons.refresh, color: Colors.blue),
                        onPressed: _refreshQrCode,
                      ),
                      const SizedBox(width: 20),
                      IconButton(
                        icon: const Icon(Icons.download, color: Colors.blue),
                        onPressed: _downloadQrCode,
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),

            // 訂單資訊
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.grey[50],
                borderRadius: BorderRadius.circular(12),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    '訂單資訊',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 12),
                  _buildInfoRow('訂單編號', _orderData['id']),
                  _buildInfoRow('商品名稱', _orderData['productName']),
                  _buildInfoRow('數量', '${_orderData['quantity']} 份'),
                  _buildInfoRow('金額', 'NT\$${_orderData['price']}'),
                  _buildInfoRow('團購主', _orderData['leaderName']),
                  _buildInfoRow('取貨地點', _orderData['pickupLocation']),
                  _buildInfoRow('取貨時間', _orderData['pickupTime']),
                  _buildInfoRow('聯絡電話', _orderData['leaderPhone']),
                ],
              ),
            ),
            const SizedBox(height: 24),

            // 取貨步驟說明
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.blue[50],
                borderRadius: BorderRadius.circular(12),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    children: [
                      Icon(Icons.info, color: Colors.blue),
                      SizedBox(width: 8),
                      Text(
                        '取貨步驟',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                          color: Colors.blue,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  _buildStep(1, '前往取貨地點', '按照指定時間前往取貨地點'),
                  _buildStep(2, '出示 QR Code', '向團購主展示此 QR Code'),
                  _buildStep(3, '掃碼確認', '團購主掃描 QR Code 確認取貨'),
                  _buildStep(4, '領取商品', '確認無誤後領取商品'),
                ],
              ),
            ),
            const SizedBox(height: 24),

            // 取貨狀態更新
            if (!_isPickupConfirmed)
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.orange[50],
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      '取貨狀態更新',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                        color: Colors.orange,
                      ),
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: () {
                              setState(() {
                                _pickupStatus = 'arrived';
                              });
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text('已通知團購主您已到達'),
                                  backgroundColor: Colors.orange,
                                ),
                              );
                            },
                            icon: const Icon(Icons.location_on),
                            label: const Text('我已到達'),
                            style: OutlinedButton.styleFrom(
                              side: const BorderSide(color: Colors.orange),
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: ElevatedButton.icon(
                            onPressed: () {
                              setState(() {
                                _pickupStatus = 'confirmed';
                                _isPickupConfirmed = true;
                              });
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text('取貨確認成功！'),
                                  backgroundColor: Colors.green,
                                ),
                              );
                            },
                            icon: const Icon(Icons.check_circle),
                            label: const Text('確認取貨'),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Colors.green,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),

            // 取貨完成顯示
            if (_isPickupConfirmed)
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.green[50],
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Row(
                      children: [
                        Icon(Icons.check_circle, color: Colors.green),
                        SizedBox(width: 8),
                        Text(
                          '取貨完成',
                          style: TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                            color: Colors.green,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Text(
                      '您已成功取貨！感謝您的購買。',
                      style: TextStyle(
                        fontSize: 16,
                        color: Colors.green[800],
                      ),
                    ),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton(
                            onPressed: () {
                              // TODO: 評價商品
                            },
                            child: const Text('評價商品'),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: ElevatedButton(
                            onPressed: () {
                              context.go('/orders');
                            },
                            child: const Text('查看訂單'),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),

            const SizedBox(height: 32),

            // 注意事項
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.red[50],
                borderRadius: BorderRadius.circular(12),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    children: [
                      Icon(Icons.warning, color: Colors.red),
                      SizedBox(width: 8),
                      Text(
                        '注意事項',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                          color: Colors.red,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  const Text(
                    '• 請在指定時間內完成取貨\n'
                    '• QR Code 請勿分享給他人\n'
                    '• 取貨時請確認商品數量與品質\n'
                    '• 如有問題請立即聯繫團購主\n'
                    '• 超過取貨時間未取貨，訂單可能被取消',
                    style: const TextStyle(
                      fontSize: 14,
                      color: Color(0xFFD32F2F),
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 32),
          ],
        ),
      ),
    );
  }

  Widget _buildInfoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 80,
            child: Text(
              '$label:',
              style: const TextStyle(
                fontWeight: FontWeight.bold,
                color: Colors.grey,
              ),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: const TextStyle(fontSize: 16),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStep(int number, String title, String description) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 30,
            height: 30,
            decoration: BoxDecoration(
              color: Colors.blue,
              borderRadius: BorderRadius.circular(15),
            ),
            child: Center(
              child: Text(
                '$number',
                style: const TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w500,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  description,
                  style: TextStyle(
                    fontSize: 14,
                    color: Colors.grey[600],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Color _getStatusColor() {
    switch (_pickupStatus) {
      case 'arrived':
        return Colors.orange;
      case 'confirmed':
        return Colors.green;
      default:
        return Colors.blue;
    }
  }

  IconData _getStatusIcon() {
    switch (_pickupStatus) {
      case 'arrived':
        return Icons.location_on;
      case 'confirmed':
        return Icons.check_circle;
      default:
        return Icons.access_time;
    }
  }

  String _getStatusText() {
    switch (_pickupStatus) {
      case 'arrived':
        return '已到達取貨地點';
      case 'confirmed':
        return '取貨完成';
      default:
        return '等待取貨';
    }
  }

  String _getStatusDescription() {
    switch (_pickupStatus) {
      case 'arrived':
        return '請等待團購主掃描 QR Code';
      case 'confirmed':
        return '您已成功取貨';
      default:
        return '請在指定時間內前往取貨';
    }
  }

  void _shareQrCode() {
    // TODO: 實作分享功能
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('分享功能開發中'),
        backgroundColor: Colors.blue,
      ),
    );
  }

  void _refreshQrCode() {
    // TODO: 實作重新產生 QR Code
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('QR Code 已更新'),
        backgroundColor: Colors.green,
      ),
    );
  }

  void _downloadQrCode() {
    // TODO: 實作下載 QR Code 圖片
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('下載功能開發中'),
        backgroundColor: Colors.blue,
      ),
    );
  }
}
