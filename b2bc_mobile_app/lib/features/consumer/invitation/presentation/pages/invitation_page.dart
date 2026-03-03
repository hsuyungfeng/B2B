import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// 消費者邀請頁面
class ConsumerInvitationPage extends ConsumerStatefulWidget {
  const ConsumerInvitationPage({super.key});

  @override
  ConsumerState<ConsumerInvitationPage> createState() =>
      _ConsumerInvitationPageState();
}

class _ConsumerInvitationPageState
    extends ConsumerState<ConsumerInvitationPage> {
  final TextEditingController _searchController = TextEditingController();
  final TextEditingController _messageController = TextEditingController();

  @override
  void dispose() {
    _searchController.dispose();
    _messageController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('邀請團購主'),
        actions: [
          IconButton(
            icon: const Icon(Icons.history),
            onPressed: () {
              // TODO: 查看邀請歷史
            },
          ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 搜尋團購主
            TextField(
              controller: _searchController,
              decoration: InputDecoration(
                hintText: '搜尋團購主名稱或地區',
                prefixIcon: const Icon(Icons.search),
                suffixIcon: _searchController.text.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.clear),
                        onPressed: () {
                          _searchController.clear();
                        },
                      )
                    : null,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
            ),
            const SizedBox(height: 16),

            // 邀請訊息
            const Text(
              '邀請訊息',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            TextField(
              controller: _messageController,
              maxLines: 4,
              decoration: InputDecoration(
                hintText: '請輸入邀請訊息...',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
            ),
            const SizedBox(height: 16),

            // 預設訊息選項
            const Text(
              '快速選擇訊息',
              style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                _buildMessageChip('您好，我想邀請您成為我的團購主！'),
                _buildMessageChip('希望能與您合作，提供更多優質商品。'),
                _buildMessageChip('對您的商品很感興趣，希望能建立合作關係。'),
                _buildMessageChip('希望能邀請您為我們社區提供團購服務。'),
              ],
            ),
            const SizedBox(height: 24),

            // 邀請按鈕
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: () {
                  _sendInvitation();
                },
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  backgroundColor: Colors.green,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(8),
                  ),
                ),
                child: const Text('發送邀請', style: TextStyle(fontSize: 16)),
              ),
            ),
            const SizedBox(height: 24),

            // 邀請說明
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.grey[50],
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: Colors.grey[300]!),
              ),
              child: const Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '邀請說明',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                  ),
                  SizedBox(height: 8),
                  Text(
                    '1. 搜尋您想邀請的團購主\n'
                    '2. 填寫邀請訊息\n'
                    '3. 發送邀請後，團購主會收到通知\n'
                    '4. 團購主接受邀請後，您就可以購買他們的商品\n'
                    '5. 您可以在邀請歷史中查看邀請狀態',
                    style: TextStyle(fontSize: 14, color: Colors.grey),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildMessageChip(String message) {
    return ChoiceChip(
      label: Text(message),
      selected: _messageController.text == message,
      onSelected: (selected) {
        if (selected) {
          setState(() {
            _messageController.text = message;
          });
        }
      },
    );
  }

  void _sendInvitation() {
    final message = _messageController.text.trim();
    if (message.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('請填寫邀請訊息'), backgroundColor: Colors.red),
      );
      return;
    }

    // TODO: 實現發送邀請的 API 呼叫
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('發送邀請'),
        content: const Text('邀請已發送！團購主將會收到您的邀請通知。'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('關閉'),
          ),
        ],
      ),
    );

    // 清空訊息
    _messageController.clear();
  }
}
