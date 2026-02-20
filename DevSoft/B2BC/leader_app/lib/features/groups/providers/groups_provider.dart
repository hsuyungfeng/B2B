import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:shared_lib/shared_lib.dart';

import '../data/models/group_model.dart';

class GroupsState {
  final List<Group> groups;
  final bool isLoading;
  final String? error;
  final Group? selectedGroup;

  GroupsState({
    this.groups = const [],
    this.isLoading = false,
    this.error,
    this.selectedGroup,
  });

  GroupsState copyWith({
    List<Group>? groups,
    bool? isLoading,
    String? error,
    Group? selectedGroup,
  }) {
    return GroupsState(
      groups: groups ?? this.groups,
      isLoading: isLoading ?? this.isLoading,
      error: error ?? this.error,
      selectedGroup: selectedGroup ?? this.selectedGroup,
    );
  }
}

class GroupsNotifier extends StateNotifier<GroupsState> {
  final Ref ref;
  final PbService pbService;

  GroupsNotifier(this.ref, this.pbService) : super(GroupsState());

  Future<void> loadGroups() async {
    try {
      state = state.copyWith(isLoading: true, error: null);

      final pb = PocketBase('http://localhost:8090');
      final currentUser = pb.authStore.record;
      if (currentUser == null) {
        throw Exception('請先登入');
      }

      final leaderId = currentUser.id;
      final response = await pbService.getList(
        'groups',
        filter: 'leader_id = "$leaderId"',
        sort: '-created',
      );

      final groups =
          response.map((record) => Group.fromJson(record.toJson())).toList();
      state = state.copyWith(groups: groups, isLoading: false);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  Future<Group?> createGroup({
    required String name,
    required String description,
    String? coverImage,
  }) async {
    try {
      final pb = PocketBase('http://localhost:8090');
      final currentUser = pb.authStore.record;
      if (currentUser == null) {
        throw Exception('請先登入');
      }

      final leaderId = currentUser.id;
      final record = await pbService.create('groups', {
        'leader_id': leaderId,
        'name': name,
        'description': description,
        'cover_image': coverImage,
        'member_count': 0,
        'status': 'active',
      });

      final newGroup = Group.fromJson(record.toJson());
      state = state.copyWith(groups: [...state.groups, newGroup]);
      return newGroup;
    } catch (e) {
      state = state.copyWith(error: e.toString());
      return null;
    }
  }

  Future<bool> updateGroup(String groupId, Map<String, dynamic> updates) async {
    try {
      await pbService.update('groups', groupId, updates);

      final updatedGroups = state.groups.map((group) {
        if (group.id == groupId) {
          return group.copyWith(
            name: updates['name'] ?? group.name,
            description: updates['description'] ?? group.description,
            coverImage: updates['cover_image'] ?? group.coverImage,
            status: updates['status'] ?? group.status,
          );
        }
        return group;
      }).toList();

      state = state.copyWith(groups: updatedGroups);
      return true;
    } catch (e) {
      state = state.copyWith(error: e.toString());
      return false;
    }
  }

  Future<bool> deleteGroup(String groupId) async {
    try {
      await pbService.delete('groups', groupId);
      final filteredGroups =
          state.groups.where((g) => g.id != groupId).toList();
      state = state.copyWith(groups: filteredGroups);
      return true;
    } catch (e) {
      state = state.copyWith(error: e.toString());
      return false;
    }
  }

  void selectGroup(Group? group) {
    state = state.copyWith(selectedGroup: group);
  }

  Future<List<GroupMember>> loadGroupMembers(String groupId) async {
    try {
      final response = await pbService.getList(
        'group_members',
        filter: 'group_id = "$groupId"',
        sort: 'created',
      );

      return response
          .map((record) => GroupMember.fromJson(record.toJson()))
          .toList();
    } catch (e) {
      state = state.copyWith(error: e.toString());
      return [];
    }
  }

  Future<bool> addMember(String groupId, String consumerId, String consumerName,
      String? consumerPhone) async {
    try {
      await pbService.create('group_members', {
        'group_id': groupId,
        'consumer_id': consumerId,
        'consumer_name': consumerName,
        'consumer_phone': consumerPhone,
        'role': 'member',
      });

      final updatedGroups = state.groups.map((group) {
        if (group.id == groupId) {
          return group.copyWith(memberCount: group.memberCount + 1);
        }
        return group;
      }).toList();

      state = state.copyWith(groups: updatedGroups);
      return true;
    } catch (e) {
      state = state.copyWith(error: e.toString());
      return false;
    }
  }

  Future<bool> removeMember(String memberId, String groupId) async {
    try {
      await pbService.delete('group_members', memberId);

      final updatedGroups = state.groups.map((group) {
        if (group.id == groupId) {
          return group.copyWith(memberCount: group.memberCount - 1);
        }
        return group;
      }).toList();

      state = state.copyWith(groups: updatedGroups);
      return true;
    } catch (e) {
      state = state.copyWith(error: e.toString());
      return false;
    }
  }
}

final groupsProvider =
    StateNotifierProvider<GroupsNotifier, GroupsState>((ref) {
  final pb = PocketBase('http://localhost:8090');
  final pbService = PbService(pb);
  return GroupsNotifier(ref, pbService);
});
