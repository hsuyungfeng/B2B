/// 邀請狀態
enum InvitationStatus {
  pending('待處理'),
  accepted('已接受'),
  rejected('已拒絕'),
  expired('已過期');

  final String displayName;

  const InvitationStatus(this.displayName);
}

/// 邀請模型
class Invitation {
  final String id;
  final String consumerId;
  final String consumerName;
  final String leaderId;
  final String? leaderName;
  final String message;
  final InvitationStatus status;
  final DateTime createdAt;
  final DateTime? respondedAt;
  final String? responseMessage;

  const Invitation({
    required this.id,
    required this.consumerId,
    required this.consumerName,
    required this.leaderId,
    this.leaderName,
    required this.message,
    required this.status,
    required this.createdAt,
    this.respondedAt,
    this.responseMessage,
  });

  /// 從 JSON 建立邀請
  factory Invitation.fromJson(Map<String, dynamic> json) {
    return Invitation(
      id: json['id'] as String,
      consumerId: json['consumerId'] as String,
      consumerName: json['consumerName'] as String,
      leaderId: json['leaderId'] as String,
      leaderName: json['leaderName'] as String?,
      message: json['message'] as String,
      status: _parseInvitationStatus(json['status'] as String),
      createdAt: DateTime.parse(json['createdAt'] as String),
      respondedAt: json['respondedAt'] != null
          ? DateTime.parse(json['respondedAt'] as String)
          : null,
      responseMessage: json['responseMessage'] as String?,
    );
  }

  /// 轉換為 JSON
  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'consumerId': consumerId,
      'consumerName': consumerName,
      'leaderId': leaderId,
      'leaderName': leaderName,
      'message': message,
      'status': status.name,
      'createdAt': createdAt.toIso8601String(),
      'respondedAt': respondedAt?.toIso8601String(),
      'responseMessage': responseMessage,
    };
  }

  /// 複製並更新
  Invitation copyWith({
    String? id,
    String? consumerId,
    String? consumerName,
    String? leaderId,
    String? leaderName,
    String? message,
    InvitationStatus? status,
    DateTime? createdAt,
    DateTime? respondedAt,
    String? responseMessage,
  }) {
    return Invitation(
      id: id ?? this.id,
      consumerId: consumerId ?? this.consumerId,
      consumerName: consumerName ?? this.consumerName,
      leaderId: leaderId ?? this.leaderId,
      leaderName: leaderName ?? this.leaderName,
      message: message ?? this.message,
      status: status ?? this.status,
      createdAt: createdAt ?? this.createdAt,
      respondedAt: respondedAt ?? this.respondedAt,
      responseMessage: responseMessage ?? this.responseMessage,
    );
  }

  /// 解析邀請狀態
  static InvitationStatus _parseInvitationStatus(String status) {
    switch (status) {
      case 'pending':
        return InvitationStatus.pending;
      case 'accepted':
        return InvitationStatus.accepted;
      case 'rejected':
        return InvitationStatus.rejected;
      case 'expired':
        return InvitationStatus.expired;
      default:
        return InvitationStatus.pending;
    }
  }

  /// 是否為待處理狀態
  bool get isPending => status == InvitationStatus.pending;

  /// 是否已處理
  bool get isProcessed => status != InvitationStatus.pending;

  /// 格式化建立時間
  String get formattedCreatedAt {
    final now = DateTime.now();
    final difference = now.difference(createdAt);

    if (difference.inDays > 0) {
      return '${difference.inDays} 天前';
    } else if (difference.inHours > 0) {
      return '${difference.inHours} 小時前';
    } else if (difference.inMinutes > 0) {
      return '${difference.inMinutes} 分鐘前';
    } else {
      return '剛剛';
    }
  }

  @override
  String toString() {
    return 'Invitation(id: $id, consumer: $consumerName, leader: $leaderName, status: $status)';
  }
}
