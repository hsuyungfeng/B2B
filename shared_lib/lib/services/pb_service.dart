import 'package:pocketbase/pocketbase.dart';

class PbService {
  final PocketBase pb;

  PbService(this.pb);

  // 通用 CRUD 操作
  Future<List<RecordModel>> getList(
    String collection, {
    String? filter,
    String? sort,
    int page = 1,
    int perPage = 50,
  }) async {
    try {
      final result = await pb.collection(collection).getList(
            page: page,
            perPage: perPage,
            filter: filter,
            sort: sort,
          );
      return result.items;
    } catch (e) {
      throw Exception('Failed to get list from $collection: $e');
    }
  }

  Future<RecordModel> getOne(String collection, String id) async {
    try {
      return await pb.collection(collection).getOne(id);
    } catch (e) {
      throw Exception('Failed to get $collection/$id: $e');
    }
  }

  Future<RecordModel> create(
      String collection, Map<String, dynamic> body) async {
    try {
      return await pb.collection(collection).create(body: body);
    } catch (e) {
      throw Exception('Failed to create in $collection: $e');
    }
  }

  Future<RecordModel> update(
      String collection, String id, Map<String, dynamic> body) async {
    try {
      return await pb.collection(collection).update(id, body: body);
    } catch (e) {
      throw Exception('Failed to update $collection/$id: $e');
    }
  }

  Future<void> delete(String collection, String id) async {
    try {
      await pb.collection(collection).delete(id);
    } catch (e) {
      throw Exception('Failed to delete $collection/$id: $e');
    }
  }

  // 檔案上傳
  Future<String> uploadFile(String collection, String recordId,
      String fieldName, List<int> fileBytes, String fileName) async {
    try {
      // 簡化版本：直接更新欄位值
      final record = await pb.collection(collection).update(recordId, body: {
        fieldName: fileName, // 實際應用中需要處理檔案上傳
      });
      return record.getStringValue(fieldName) ?? '';
    } catch (e) {
      throw Exception('Failed to upload file to $collection/$recordId: $e');
    }
  }

  // Realtime 訂閱
  void subscribe(String collection, String topic,
      Function(RecordSubscriptionEvent) callback) {
    pb.collection(collection).subscribe(topic, callback);
  }

  void unsubscribe(String collection, {String? topic}) {
    if (topic != null) {
      pb.collection(collection).unsubscribe(topic);
    } else {
      pb.collection(collection).unsubscribe();
    }
  }

  // 批次操作
  Future<List<RecordModel>> batchCreate(
      String collection, List<Map<String, dynamic>> items) async {
    final results = <RecordModel>[];
    for (final item in items) {
      try {
        final record = await create(collection, item);
        results.add(record);
      } catch (e) {
        print('Failed to create item in batch: $e');
      }
    }
    return results;
  }

  // 查詢輔助方法
  Future<RecordModel?> findFirst(String collection, String filter) async {
    try {
      final result = await getList(collection, filter: filter, perPage: 1);
      return result.isNotEmpty ? result.first : null;
    } catch (e) {
      return null;
    }
  }

  Future<List<RecordModel>> findAll(String collection, {String? filter}) async {
    final allItems = <RecordModel>[];
    int page = 1;
    bool hasMore = true;

    while (hasMore) {
      final result =
          await getList(collection, filter: filter, page: page, perPage: 100);
      allItems.addAll(result);
      hasMore = result.length == 100;
      page++;
    }

    return allItems;
  }

  // 驗證 token
  bool get isAuthenticated => pb.authStore.isValid;
  String? get authToken => pb.authStore.token;
  RecordModel? get authRecord => pb.authStore.record;

  // 登出
  Future<void> logout() async {
    pb.authStore.clear();
  }
}
