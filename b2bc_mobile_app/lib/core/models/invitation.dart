import 'package:json_annotation/json_annotation.dart';

part 'invitation.g.dart';

/// 邀請模型
@JsonSerializable()
class Invitation {
  final String id;
  final String consumerId;
  final String leaderId;
  final String leaderName;
  final String status;
  final String? message;
  final DateTime createdAt;
  final DateTime? respondedAt;

  Invitation({
    required this.id,
    required this.consumerId,
    required this.leaderId,
    required this.leaderName,
    required this.status,
    this.message,
    required this.createdAt,
    this.respondedAt,
  });

  factory Invitation.fromJson(Map<String, dynamic> json) =>
      _$InvitationFromJson(json);

  Map<String, dynamic> toJson() => _$InvitationToJson(this);
}
