import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:b2bc_mobile_app/core/models/invitation.dart';

/// 邀請歷史頁面
class InvitationHistoryPage extends ConsumerStatefulWidget {
  const InvitationHistoryPage({super.key});

  @override
  ConsumerState<InvitationHistoryPage> createState() =>
      _InvitationHistoryPageState();
}

class _InvitationHistoryPageState extends ConsumerState<InvitationHistoryPage> {
  final List<Invitation> _invitations = [];
  bool _isLoading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadInvitations();
  }

  Future<void> _loadInvitations() async {
    try {
      // TODO: 從 API 載入邀請歷史
      // 暫時使用模擬資料
      await Future.delayed(const Duration(seconds: 1));

      setState(() {
        _invitations.addAll([
          Invitation(
            id: '1',
            consumerId: 'consumer1',
            leaderId: 'leader1',
            leaderName: '台北團購王',
            status: 'accepted',
            message: '您好，我想邀請您成為我的團購主',
            createdAt: DateTime.now().subtract(const Duration(days: 3)),
            respondedAt: DateTime.now().subtract(const Duration(days: 2)),
          ),
          Invitation(
            id: '2',
            consumerId: 'consumer1',
            leaderId: 'leader2',
            leaderName: '新北美食團',
            status: 'pending',
            message: '希望可以購買您的商品',
            createdAt: DateTime.now().subtract(const Duration(days: 1)),
          ),
          Invitation(
            id: '3',
            consumerId: 'consumer1',
            leaderId: 'leader3',
            leaderName: '桃園生活家',
            status: 'rejected',
            message: '邀請您成為我的團購主',
            createdAt: DateTime.now().subtract(const Duration(days: 5)),
            respondedAt: DateTime.now().subtract(const Duration(days: 4)),
          ),
        ]);
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _error = '載入邀請歷史失敗: ${e.toString()}';
        _isLoading = false;
      });
    }
  }

  String _getStatusText(String status) {
    switch (status) {
      case 'pending':
        return '待回覆';
      case 'accepted':
        return '已接受';
      case 'rejected':
        return '已拒絕';
      default:
        return status;
    }
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'pending':
        return Colors.orange;
      case 'accepted':
        return Colors.green;
      case 'rejected':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('邀請歷史'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _loadInvitations,
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(Icons.error, size: 64, color: Colors.red),
                      const SizedBox(height: 16),
                      Text(
                        _error!,
                        style: const TextStyle(color: Colors.red),
                        textAlign: TextAlign.center,
                      ),
                      const SizedBox(height: 16),
                      ElevatedButton(
                        onPressed: _loadInvitations,
                        child: const Text('重新載入'),
                      ),
                    ],
                  ),
                )
              : _invitations.isEmpty
                  ? Center(
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const Icon(Icons.history,
                              size: 64, color: Colors.grey),
                          const SizedBox(height: 16),
                          const Text(
                            '還沒有邀請記錄',
                            style: TextStyle(fontSize: 16, color: Colors.grey),
                          ),
                          const SizedBox(height: 8),
                          ElevatedButton(
                            onPressed: () {
                              Navigator.pop(context);
                            },
                            child: const Text('去邀請團購主'),
                          ),
                        ],
                      ),
                    )
                  : ListView.builder(
                      padding: const EdgeInsets.all(16),
                      itemCount: _invitations.length,
                      itemBuilder: (context, index) {
                        final invitation = _invitations[index];
                        return Card(
                          margin: const EdgeInsets.only(bottom: 12),
                          child: Padding(
                            padding: const EdgeInsets.all(16),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Text(
                                      invitation.leaderName,
                                      style: const TextStyle(
                                        fontSize: 16,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                    Chip(
                                      label: Text(
                                        _getStatusText(invitation.status),
                                        style: const TextStyle(
                                          color: Colors.white,
                                          fontSize: 12,
                                        ),
                                      ),
                                      backgroundColor:
                                          _getStatusColor(invitation.status),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 8),
                                if (invitation.message != null)
                                  Text(
                                    '訊息: ${invitation.message}',
                                    style: const TextStyle(color: Colors.grey),
                                  ),
                                const SizedBox(height: 8),
                                Row(
                                  children: [
                                    const Icon(Icons.access_time, size: 14),
                                    const SizedBox(width: 4),
                                    Text(
                                      '發送時間: ${invitation.createdAt.toString().substring(0, 10)}',
                                      style: const TextStyle(fontSize: 12),
                                    ),
                                  ],
                                ),
                                if (invitation.respondedAt != null)
                                  Padding(
                                    padding: const EdgeInsets.only(top: 4),
                                    child: Row(
                                      children: [
                                        const Icon(Icons.check_circle,
                                            size: 14),
                                        const SizedBox(width: 4),
                                        Text(
                                          '回覆時間: ${invitation.respondedAt!.toString().substring(0, 10)}',
                                          style: const TextStyle(fontSize: 12),
                                        ),
                                      ],
                                    ),
                                  ),
                                if (invitation.status == 'pending')
                                  Padding(
                                    padding: const EdgeInsets.only(top: 12),
                                    child: Row(
                                      children: [
                                        Expanded(
                                          child: OutlinedButton(
                                            onPressed: () {
                                              _cancelInvitation(invitation.id);
                                            },
                                            child: const Text('取消邀請'),
                                          ),
                                        ),
                                        const SizedBox(width: 8),
                                        Expanded(
                                          child: ElevatedButton(
                                            onPressed: () {
                                              _resendInvitation(invitation);
                                            },
                                            child: const Text('重新發送'),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
    );
  }

  void _cancelInvitation(String invitationId) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('取消邀請'),
        content: const Text('確定要取消這個邀請嗎？'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('取消'),
          ),
          TextButton(
            onPressed: () {
              Navigator.pop(context);
              // TODO: 呼叫 API 取消邀請
              setState(() {
                _invitations.removeWhere((inv) => inv.id == invitationId);
              });
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('邀請已取消')),
              );
            },
            child: const Text('確定'),
          ),
        ],
      ),
    );
  }

  void _resendInvitation(Invitation invitation) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('重新發送邀請'),
        content: const Text('確定要重新發送邀請給這個團購主嗎？'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('取消'),
          ),
          TextButton(
            onPressed: () {
              Navigator.pop(context);
              // TODO: 呼叫 API 重新發送邀請
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('邀請已重新發送')),
              );
            },
            child: const Text('確定'),
          ),
        ],
      ),
    );
  }
}
