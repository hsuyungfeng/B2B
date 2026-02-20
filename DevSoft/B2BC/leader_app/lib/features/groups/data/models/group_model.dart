class Group {
  final String id;
  final String leaderId;
  final String name;
  final String description;
  final String? coverImage;
  final int memberCount;
  final String status; // active, closed, archived
  final DateTime createdAt;
  final DateTime updatedAt;

  Group({
    required this.id,
    required this.leaderId,
    required this.name,
    required this.description,
    this.coverImage,
    this.memberCount = 0,
    this.status = 'active',
    required this.createdAt,
    required this.updatedAt,
  });

  factory Group.fromJson(Map<String, dynamic> json) {
    return Group(
      id: json['id'] ?? '',
      leaderId: json['leader_id'] ?? '',
      name: json['name'] ?? '',
      description: json['description'] ?? '',
      coverImage: json['cover_image'],
      memberCount: json['member_count'] ?? 0,
      status: json['status'] ?? 'active',
      createdAt: DateTime.parse(json['created']),
      updatedAt: DateTime.parse(json['updated']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'leader_id': leaderId,
      'name': name,
      'description': description,
      'cover_image': coverImage,
      'member_count': memberCount,
      'status': status,
    };
  }

  Group copyWith({
    String? id,
    String? leaderId,
    String? name,
    String? description,
    String? coverImage,
    int? memberCount,
    String? status,
    DateTime? createdAt,
    DateTime? updatedAt,
  }) {
    return Group(
      id: id ?? this.id,
      leaderId: leaderId ?? this.leaderId,
      name: name ?? this.name,
      description: description ?? this.description,
      coverImage: coverImage ?? this.coverImage,
      memberCount: memberCount ?? this.memberCount,
      status: status ?? this.status,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }
}

class GroupMember {
  final String id;
  final String groupId;
  final String consumerId;
  final String consumerName;
  final String? consumerPhone;
  final String role; // member, admin
  final DateTime joinedAt;

  GroupMember({
    required this.id,
    required this.groupId,
    required this.consumerId,
    required this.consumerName,
    this.consumerPhone,
    this.role = 'member',
    required this.joinedAt,
  });

  factory GroupMember.fromJson(Map<String, dynamic> json) {
    return GroupMember(
      id: json['id'] ?? '',
      groupId: json['group_id'] ?? '',
      consumerId: json['consumer_id'] ?? '',
      consumerName: json['consumer_name'] ?? '',
      consumerPhone: json['consumer_phone'],
      role: json['role'] ?? 'member',
      joinedAt: DateTime.parse(json['created']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'group_id': groupId,
      'consumer_id': consumerId,
      'consumer_name': consumerName,
      'consumer_phone': consumerPhone,
      'role': role,
    };
  }
}
