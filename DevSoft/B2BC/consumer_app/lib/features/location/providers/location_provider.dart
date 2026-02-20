import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import '../services/geolocator_service.dart';

/// 位置狀態
class LocationState {
  final Position? currentPosition;
  final Position? lastKnownPosition;
  final bool isLoading;
  final String? error;
  final bool permissionGranted;
  final bool locationServiceEnabled;

  const LocationState({
    this.currentPosition,
    this.lastKnownPosition,
    this.isLoading = false,
    this.error,
    this.permissionGranted = false,
    this.locationServiceEnabled = false,
  });

  /// 是否有有效位置
  bool get hasValidPosition => currentPosition != null;

  /// 獲取緯度
  double? get latitude => currentPosition?.latitude;

  /// 獲取經度
  double? get longitude => currentPosition?.longitude;

  /// 複製並更新
  LocationState copyWith({
    Position? currentPosition,
    Position? lastKnownPosition,
    bool? isLoading,
    String? error,
    bool? permissionGranted,
    bool? locationServiceEnabled,
  }) {
    return LocationState(
      currentPosition: currentPosition ?? this.currentPosition,
      lastKnownPosition: lastKnownPosition ?? this.lastKnownPosition,
      isLoading: isLoading ?? this.isLoading,
      error: error ?? this.error,
      permissionGranted: permissionGranted ?? this.permissionGranted,
      locationServiceEnabled:
          locationServiceEnabled ?? this.locationServiceEnabled,
    );
  }

  @override
  String toString() {
    return 'LocationState(currentPosition: $currentPosition, '
        'lastKnownPosition: $lastKnownPosition, '
        'isLoading: $isLoading, error: $error, '
        'permissionGranted: $permissionGranted, '
        'locationServiceEnabled: $locationServiceEnabled)';
  }
}

/// 位置 Provider
class LocationNotifier extends StateNotifier<LocationState> {
  final GeolocatorService _geolocatorService;
  StreamSubscription<Position>? _positionStreamSubscription;

  LocationNotifier()
      : _geolocatorService = GeolocatorService(),
        super(const LocationState());

  /// 初始化位置服務
  Future<void> initialize() async {
    try {
      state = state.copyWith(isLoading: true, error: null);

      // 檢查位置服務
      final serviceEnabled =
          await _geolocatorService.isLocationServiceEnabled();
      state = state.copyWith(locationServiceEnabled: serviceEnabled);

      if (!serviceEnabled) {
        state = state.copyWith(
          isLoading: false,
          error: '位置服務未啟用，請開啟位置服務',
        );
        return;
      }

      // 檢查權限
      final permission = await _geolocatorService.checkPermission();
      final permissionGranted = permission == LocationPermission.always ||
          permission == LocationPermission.whileInUse;

      state = state.copyWith(permissionGranted: permissionGranted);

      if (!permissionGranted) {
        state = state.copyWith(
          isLoading: false,
          error: '位置權限未授予，請授予位置權限',
        );
        return;
      }

      // 獲取最後已知位置
      final lastKnownPosition = await _geolocatorService.getLastKnownPosition();
      if (lastKnownPosition != null) {
        state = state.copyWith(lastKnownPosition: lastKnownPosition);
      }

      // 獲取當前位置
      await getCurrentPosition();

      // 開始監聽位置變化
      _startPositionStream();

      state = state.copyWith(isLoading: false);
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: '初始化位置服務失敗: ${e.toString()}',
      );
    }
  }

  /// 獲取當前位置
  Future<void> getCurrentPosition() async {
    try {
      state = state.copyWith(isLoading: true, error: null);

      final position = await _geolocatorService.getCurrentPositionSafely();
      state = state.copyWith(
        currentPosition: position,
        isLoading: false,
      );
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: '獲取位置失敗: ${e.toString()}',
      );
    }
  }

  /// 請求位置權限
  Future<void> requestPermission() async {
    try {
      state = state.copyWith(isLoading: true, error: null);

      final permission = await _geolocatorService.requestPermission();
      final permissionGranted = permission == LocationPermission.always ||
          permission == LocationPermission.whileInUse;

      state = state.copyWith(
        permissionGranted: permissionGranted,
        isLoading: false,
      );

      if (permissionGranted) {
        await getCurrentPosition();
        _startPositionStream();
      } else {
        state = state.copyWith(
          error: '位置權限被拒絕',
        );
      }
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: '請求權限失敗: ${e.toString()}',
      );
    }
  }

  /// 檢查是否在 5km 範圍內
  bool isWithin5Km(double targetLatitude, double targetLongitude) {
    final currentPosition = state.currentPosition;
    if (currentPosition == null) return false;

    return _geolocatorService.isWithin5Km(
      userLatitude: currentPosition.latitude,
      userLongitude: currentPosition.longitude,
      targetLatitude: targetLatitude,
      targetLongitude: targetLongitude,
    );
  }

  /// 計算距離（單位：公尺）
  double? calculateDistance(
    double targetLatitude,
    double targetLongitude,
  ) {
    final currentPosition = state.currentPosition;
    if (currentPosition == null) return null;

    return _geolocatorService.calculateDistance(
      currentPosition.latitude,
      currentPosition.longitude,
      targetLatitude,
      targetLongitude,
    );
  }

  /// 開始監聽位置變化
  void _startPositionStream() {
    _positionStreamSubscription?.cancel();

    _positionStreamSubscription = _geolocatorService.getPositionStream().listen(
      (position) {
        state = state.copyWith(currentPosition: position);
      },
      onError: (error) {
        state = state.copyWith(error: '位置監聽錯誤: $error');
      },
    );
  }

  /// 停止監聽位置變化
  void stopPositionStream() {
    _positionStreamSubscription?.cancel();
    _positionStreamSubscription = null;
  }

  /// 清除錯誤
  void clearError() {
    state = state.copyWith(error: null);
  }

  /// 重置狀態
  void reset() {
    stopPositionStream();
    state = const LocationState();
  }

  @override
  void dispose() {
    stopPositionStream();
    super.dispose();
  }
}

/// Provider 定義
final locationProvider = StateNotifierProvider<LocationNotifier, LocationState>(
  (ref) => LocationNotifier(),
);

/// 位置服務 Provider
final geolocatorServiceProvider = Provider<GeolocatorService>(
  (ref) => GeolocatorService(),
);

/// 位置狀態選擇器
final currentPositionProvider = Provider<Position?>(
  (ref) => ref.watch(locationProvider).currentPosition,
);

final isLoadingLocationProvider = Provider<bool>(
  (ref) => ref.watch(locationProvider).isLoading,
);

final locationErrorProvider = Provider<String?>(
  (ref) => ref.watch(locationProvider).error,
);

final hasValidPositionProvider = Provider<bool>(
  (ref) => ref.watch(locationProvider).hasValidPosition,
);

/// 位置初始化 Provider
final locationInitializationProvider = FutureProvider<void>(
  (ref) async {
    final locationNotifier = ref.read(locationProvider.notifier);
    await locationNotifier.initialize();
  },
);
