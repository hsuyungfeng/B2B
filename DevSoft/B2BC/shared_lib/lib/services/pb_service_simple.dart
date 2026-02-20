import 'package:pocketbase/pocketbase.dart';

/// 簡化的 PocketBase 服務
class PbService {
  final PocketBase pb;

  PbService(this.pb);

  /// 檢查是否已認證
  bool get isAuthenticated => pb.authStore.isValid;

  /// 取得當前使用者
  RecordModel? get currentUser => pb.authStore.record;

  /// 取得認證 token
  String? get authToken => pb.authStore.token;

  /// 登出
  Future<void> logout() async {
    pb.authStore.clear();
  }

  /// 取得列表
  Future<List<RecordModel>> getList(String collection,
      {String? filter, String? sort, int page = 1}) async {
    try {
      final result = await pb.collection(collection).getList(
            page: page,
            perPage: 50,
            filter: filter,
            sort: sort,
          );
      return result.items;
    } catch (e) {
      throw Exception('Failed to get list from $collection: $e');
    }
  }

  /// 取得單一項目
  Future<RecordModel> getOne(String collection, String id) async {
    try {
      return await pb.collection(collection).getOne(id);
    } catch (e) {
      throw Exception('Failed to get $collection/$id: $e');
    }
  }

  /// 建立項目
  Future<RecordModel> create(
      String collection, Map<String, dynamic> data) async {
    try {
      return await pb.collection(collection).create(body: data);
    } catch (e) {
      throw Exception('Failed to create in $collection: $e');
    }
  }

  /// 更新項目
  Future<RecordModel> update(
      String collection, String id, Map<String, dynamic> data) async {
    try {
      return await pb.collection(collection).update(id, body: data);
    } catch (e) {
      throw Exception('Failed to update $collection/$id: $e');
    }
  }

  /// 刪除項目
  Future<void> delete(String collection, String id) async {
    try {
      await pb.collection(collection).delete(id);
    } catch (e) {
      throw Exception('Failed to delete $collection/$id: $e');
    }
  }
}
