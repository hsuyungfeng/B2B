import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

// API 基礎 URL
const String baseUrl = 'http://localhost:3000/api';

// API 客戶端
class ApiClient {
  final Dio _dio;
  final FlutterSecureStorage _secureStorage;

  ApiClient(this._dio, this._secureStorage) {
    _dio.options.baseUrl = baseUrl;
    _dio.options.connectTimeout = const Duration(seconds: 30);
    _dio.options.receiveTimeout = const Duration(seconds: 30);

    // 添加攔截器
    _dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          // 添加 token
          final token = await _secureStorage.read(key: 'access_token');
          if (token != null) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          return handler.next(options);
        },
        onError: (error, handler) async {
          // 處理 401 錯誤，嘗試刷新 token
          if (error.response?.statusCode == 401) {
            try {
              final refreshToken = await _secureStorage.read(
                key: 'refresh_token',
              );
              if (refreshToken != null) {
                // 刷新 token
                final response = await _dio.post(
                  '/auth/refresh',
                  data: {'refreshToken': refreshToken},
                );

                final newAccessToken = response.data['accessToken'];
                final newRefreshToken = response.data['refreshToken'];

                await _secureStorage.write(
                  key: 'access_token',
                  value: newAccessToken,
                );
                await _secureStorage.write(
                  key: 'refresh_token',
                  value: newRefreshToken,
                );

                // 重試原始請求
                error.requestOptions.headers['Authorization'] =
                    'Bearer $newAccessToken';
                final retryResponse = await _dio.request(
                  error.requestOptions.path,
                  options: Options(
                    method: error.requestOptions.method,
                    headers: error.requestOptions.headers,
                  ),
                  data: error.requestOptions.data,
                  queryParameters: error.requestOptions.queryParameters,
                );
                return handler.resolve(retryResponse);
              }
            } catch (e) {
              // 刷新失敗，清除 token
              await _secureStorage.delete(key: 'access_token');
              await _secureStorage.delete(key: 'refresh_token');
            }
          }
          return handler.next(error);
        },
      ),
    );
  }

  // GET 請求
  Future<Response> get(
    String path, {
    Map<String, dynamic>? queryParameters,
  }) async {
    return _dio.get(path, queryParameters: queryParameters);
  }

  // POST 請求
  Future<Response> post(
    String path, {
    dynamic data,
    Map<String, dynamic>? queryParameters,
  }) async {
    return _dio.post(path, data: data, queryParameters: queryParameters);
  }

  // PUT 請求
  Future<Response> put(
    String path, {
    dynamic data,
    Map<String, dynamic>? queryParameters,
  }) async {
    return _dio.put(path, data: data, queryParameters: queryParameters);
  }

  // DELETE 請求
  Future<Response> delete(
    String path, {
    dynamic data,
    Map<String, dynamic>? queryParameters,
  }) async {
    return _dio.delete(path, data: data, queryParameters: queryParameters);
  }
}

// Provider
final apiClientProvider = Provider<ApiClient>((ref) {
  final dio = Dio();
  final secureStorage = FlutterSecureStorage();
  return ApiClient(dio, secureStorage);
});
