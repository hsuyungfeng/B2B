import 'package:dio/dio.dart';
import 'package:flutter/material.dart';

/// API 錯誤類型
enum ApiErrorType {
  network, // 網路錯誤
  timeout, // 超時錯誤
  unauthorized, // 未授權
  forbidden, // 禁止訪問
  notFound, // 資源不存在
  server, // 伺服器錯誤
  validation, // 驗證錯誤
  unknown, // 未知錯誤
}

/// API 錯誤
class ApiError {
  final ApiErrorType type;
  final String message;
  final int? statusCode;
  final dynamic data;

  ApiError({
    required this.type,
    required this.message,
    this.statusCode,
    this.data,
  });

  /// 從 Dio 錯誤創建
  factory ApiError.fromDioError(DioException error) {
    if (error.type == DioExceptionType.connectionTimeout ||
        error.type == DioExceptionType.sendTimeout ||
        error.type == DioExceptionType.receiveTimeout) {
      return ApiError(
        type: ApiErrorType.timeout,
        message: '請求超時，請檢查網路連接',
        statusCode: error.response?.statusCode,
        data: error.response?.data,
      );
    }

    if (error.type == DioExceptionType.connectionError) {
      return ApiError(
        type: ApiErrorType.network,
        message: '網路連接失敗，請檢查網路設置',
        statusCode: error.response?.statusCode,
        data: error.response?.data,
      );
    }

    if (error.response != null) {
      final statusCode = error.response!.statusCode;
      final data = error.response!.data;

      switch (statusCode) {
        case 401:
          return ApiError(
            type: ApiErrorType.unauthorized,
            message: data['message']?.toString() ?? '未授權，請重新登入',
            statusCode: statusCode,
            data: data,
          );
        case 403:
          return ApiError(
            type: ApiErrorType.forbidden,
            message: data['message']?.toString() ?? '沒有權限訪問此資源',
            statusCode: statusCode,
            data: data,
          );
        case 404:
          return ApiError(
            type: ApiErrorType.notFound,
            message: data['message']?.toString() ?? '資源不存在',
            statusCode: statusCode,
            data: data,
          );
        case 422:
          return ApiError(
            type: ApiErrorType.validation,
            message: data['message']?.toString() ?? '資料驗證失敗',
            statusCode: statusCode,
            data: data,
          );
        case 500:
        case 502:
        case 503:
        case 504:
          return ApiError(
            type: ApiErrorType.server,
            message: data['message']?.toString() ?? '伺服器錯誤，請稍後再試',
            statusCode: statusCode,
            data: data,
          );
        default:
          return ApiError(
            type: ApiErrorType.unknown,
            message: data['message']?.toString() ?? '發生未知錯誤',
            statusCode: statusCode,
            data: data,
          );
      }
    }

    return ApiError(
      type: ApiErrorType.unknown,
      message: error.message ?? '發生未知錯誤',
      statusCode: error.response?.statusCode,
      data: error.response?.data,
    );
  }

  /// 顯示錯誤訊息
  static void showErrorSnackBar(BuildContext context, ApiError error) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(error.message),
        backgroundColor: _getErrorColor(error.type),
        duration: const Duration(seconds: 3),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  /// 顯示錯誤對話框
  static Future<void> showErrorDialog(
    BuildContext context,
    ApiError error, {
    String? title,
    VoidCallback? onRetry,
  }) async {
    return showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(title ?? '錯誤'),
        content: Text(error.message),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: const Text('確定'),
          ),
          if (onRetry != null)
            TextButton(
              onPressed: () {
                Navigator.of(context).pop();
                onRetry();
              },
              child: const Text('重試'),
            ),
        ],
      ),
    );
  }

  /// 根據錯誤類型獲取顏色
  static Color _getErrorColor(ApiErrorType type) {
    switch (type) {
      case ApiErrorType.network:
      case ApiErrorType.timeout:
        return Colors.orange;
      case ApiErrorType.unauthorized:
      case ApiErrorType.forbidden:
        return Colors.red;
      case ApiErrorType.server:
        return Colors.deepPurple;
      case ApiErrorType.validation:
        return Colors.amber;
      default:
        return Colors.grey;
    }
  }

  @override
  String toString() =>
      'ApiError(type: $type, message: $message, statusCode: $statusCode)';
}

/// 錯誤處理擴展
extension DioErrorExtension on DioException {
  ApiError toApiError() => ApiError.fromDioError(this);
}

/// 安全執行 API 呼叫
Future<T> safeApiCall<T>(
  Future<T> Function() apiCall, {
  required BuildContext context,
  bool showError = true,
  VoidCallback? onError,
}) async {
  try {
    return await apiCall();
  } on DioException catch (e) {
    final error = e.toApiError();

    if (showError && context.mounted) {
      ApiError.showErrorSnackBar(context, error);
    }

    if (onError != null) {
      onError();
    }

    throw error;
  } catch (e) {
    final error = ApiError(type: ApiErrorType.unknown, message: e.toString());

    if (showError && context.mounted) {
      ApiError.showErrorSnackBar(context, error);
    }

    if (onError != null) {
      onError();
    }

    throw error;
  }
}
