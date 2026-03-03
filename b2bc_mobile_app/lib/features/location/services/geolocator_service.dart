import 'package:geolocator/geolocator.dart';

/// 地理定位服務，封裝 geolocator 套件的功能
class GeolocatorService {
  /// 檢查位置服務是否啟用
  Future<bool> isLocationServiceEnabled() async {
    return await Geolocator.isLocationServiceEnabled();
  }

  /// 檢查位置權限狀態
  Future<LocationPermission> checkPermission() async {
    return await Geolocator.checkPermission();
  }

  /// 請求位置權限
  Future<LocationPermission> requestPermission() async {
    return await Geolocator.requestPermission();
  }

  /// 獲取當前位置
  Future<Position> getCurrentPosition({
    LocationAccuracy desiredAccuracy = LocationAccuracy.best,
    bool forceAndroidLocationManager = false,
    Duration? timeLimit,
  }) async {
    return await Geolocator.getCurrentPosition(
      desiredAccuracy: desiredAccuracy,
      forceAndroidLocationManager: forceAndroidLocationManager,
      timeLimit: timeLimit,
    );
  }

  /// 獲取最後已知位置
  Future<Position?> getLastKnownPosition() async {
    return await Geolocator.getLastKnownPosition();
  }

  /// 監聽位置變化
  Stream<Position> getPositionStream({
    LocationAccuracy desiredAccuracy = LocationAccuracy.best,
    int distanceFilter = 10,
    bool forceAndroidLocationManager = false,
    Duration? timeInterval,
  }) {
    final locationSettings = LocationSettings(
      accuracy: desiredAccuracy,
      distanceFilter: distanceFilter,
    );

    return Geolocator.getPositionStream(locationSettings: locationSettings);
  }

  /// 計算兩個坐標點之間的距離（單位：公尺）
  double calculateDistance(
    double startLatitude,
    double startLongitude,
    double endLatitude,
    double endLongitude,
  ) {
    return Geolocator.distanceBetween(
      startLatitude,
      startLongitude,
      endLatitude,
      endLongitude,
    );
  }

  /// 檢查並請求位置權限（完整流程）
  Future<LocationPermission> checkAndRequestPermission() async {
    // 檢查位置服務是否啟用
    final serviceEnabled = await isLocationServiceEnabled();
    if (!serviceEnabled) {
      throw Exception('位置服務未啟用，請開啟位置服務');
    }

    // 檢查權限狀態
    LocationPermission permission = await checkPermission();

    if (permission == LocationPermission.denied) {
      permission = await requestPermission();
      if (permission == LocationPermission.denied) {
        throw Exception('位置權限被拒絕');
      }
    }

    if (permission == LocationPermission.deniedForever) {
      throw Exception('位置權限被永久拒絕，請到設定中開啟');
    }

    return permission;
  }

  /// 安全獲取當前位置（包含權限檢查）
  Future<Position> getCurrentPositionSafely({
    LocationAccuracy desiredAccuracy = LocationAccuracy.best,
    bool forceAndroidLocationManager = false,
    Duration? timeLimit,
  }) async {
    // 檢查並請求權限
    await checkAndRequestPermission();

    // 獲取位置
    return await getCurrentPosition(
      desiredAccuracy: desiredAccuracy,
      forceAndroidLocationManager: forceAndroidLocationManager,
      timeLimit: timeLimit,
    );
  }

  /// 檢查是否在指定範圍內（單位：公尺）
  bool isWithinRadius({
    required double userLatitude,
    required double userLongitude,
    required double targetLatitude,
    required double targetLongitude,
    required double radiusInMeters,
  }) {
    final distance = calculateDistance(
      userLatitude,
      userLongitude,
      targetLatitude,
      targetLongitude,
    );
    return distance <= radiusInMeters;
  }

  /// 檢查是否在 5 公里範圍內
  bool isWithin5Km({
    required double userLatitude,
    required double userLongitude,
    required double targetLatitude,
    required double targetLongitude,
  }) {
    return isWithinRadius(
      userLatitude: userLatitude,
      userLongitude: userLongitude,
      targetLatitude: targetLatitude,
      targetLongitude: targetLongitude,
      radiusInMeters: 5000, // 5 公里 = 5000 公尺
    );
  }
}
