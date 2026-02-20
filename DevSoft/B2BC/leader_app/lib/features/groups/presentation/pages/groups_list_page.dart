import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../providers/groups_provider.dart';
import '../../data/models/group_model.dart';
import '../widgets/group_card.dart';
import '../widgets/create_group_dialog.dart';

class GroupsListPage extends ConsumerStatefulWidget {
  const GroupsListPage({super.key});

  @override
  ConsumerState<GroupsListPage> createState() => _GroupsListPageState();
}

class _GroupsListPageState extends ConsumerState<GroupsListPage> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(groupsProvider.notifier).loadGroups();
    });
  }

  @override
  Widget build(BuildContext context) {
    final groupsState = ref.watch(groupsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('我的團購群'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => ref.read(groupsProvider.notifier).loadGroups(),
          ),
        ],
      ),
      body: _buildBody(groupsState),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showCreateGroupDialog(context),
        child: const Icon(Icons.add),
      ),
    );
  }

  Widget _buildBody(GroupsState state) {
    if (state.isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    if (state.error != null) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text('錯誤: ${state.error}'),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () => ref.read(groupsProvider.notifier).loadGroups(),
              child: const Text('重試'),
            ),
          ],
        ),
      );
    }

    if (state.groups.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.group, size: 64, color: Colors.grey),
            const SizedBox(height: 16),
            const Text(
              '尚未建立任何團購群',
              style: TextStyle(fontSize: 18, color: Colors.grey),
            ),
            const SizedBox(height: 8),
            const Text(
              '點擊右下角 + 按鈕建立第一個團購群',
              style: TextStyle(color: Colors.grey),
            ),
            const SizedBox(height: 24),
            ElevatedButton(
              onPressed: () => _showCreateGroupDialog(context),
              child: const Text('建立團購群'),
            ),
          ],
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: () async {
        await ref.read(groupsProvider.notifier).loadGroups();
      },
      child: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: state.groups.length,
        itemBuilder: (context, index) {
          final group = state.groups[index];
          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: GroupCard(
              group: group,
              onTap: () => _navigateToGroupDetail(context, group),
              onEdit: () => _showEditGroupDialog(context, group),
              onDelete: () => _showDeleteConfirmation(context, group),
            ),
          );
        },
      ),
    );
  }

  Future<void> _showCreateGroupDialog(BuildContext context) async {
    final result = await showDialog<Map<String, dynamic>>(
      context: context,
      builder: (context) => const CreateGroupDialog(),
    );

    if (result != null) {
      final notifier = ref.read(groupsProvider.notifier);
      final newGroup = await notifier.createGroup(
        name: result['name']!,
        description: result['description']!,
        coverImage: result['coverImage'],
      );

      if (newGroup != null) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('團購群建立成功')),
        );
      }
    }
  }

  Future<void> _showEditGroupDialog(BuildContext context, Group group) async {
    final result = await showDialog<Map<String, dynamic>>(
      context: context,
      builder: (context) => CreateGroupDialog(
        initialName: group.name,
        initialDescription: group.description,
        isEditMode: true,
      ),
    );

    if (result != null) {
      final notifier = ref.read(groupsProvider.notifier);
      final success = await notifier.updateGroup(group.id, {
        'name': result['name'],
        'description': result['description'],
        'cover_image': result['coverImage'],
      });

      if (success) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('團購群更新成功')),
        );
      }
    }
  }

  Future<void> _showDeleteConfirmation(
      BuildContext context, Group group) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('確認刪除'),
        content: Text('確定要刪除團購群「${group.name}」嗎？此操作無法復原。'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text('取消'),
          ),
          TextButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: const Text('刪除', style: TextStyle(color: Colors.red)),
          ),
        ],
      ),
    );

    if (confirmed == true) {
      final notifier = ref.read(groupsProvider.notifier);
      final success = await notifier.deleteGroup(group.id);

      if (success) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('團購群已刪除')),
        );
      }
    }
  }

  void _navigateToGroupDetail(BuildContext context, Group group) {
    context.push('/group-detail', extra: group);
  }
}
