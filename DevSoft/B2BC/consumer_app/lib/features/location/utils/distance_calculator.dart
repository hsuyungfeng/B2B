import 'dart:math';

/// 距離計算工具類別
class DistanceCalculator {
  /// 地球半徑（單位：公尺）
  static const double earthRadius = 6371000.0; // 6371 km

  /// 使用 Haversine 公式計算兩個坐標點之間的距離（單位：公尺）
  /// 公式：a = sin²(Δφ/2) + cos φ1 ⋅ cos φ2 ⋅ sin²(Δλ/2)
  ///       c = 2 ⋅ atan2(√a, √(1−a))
  ///       d = R ⋅ c
  static double calculateHaversineDistance(
    double lat1,
    double lon1,
    double lat2,
    double lon2,
  ) {
    // 將角度轉換為弧度
    final double lat1Rad = _degreesToRadians(lat1);
    final double lon1Rad = _degreesToRadians(lon1);
    final double lat2Rad = _degreesToRadians(lat2);
    final double lon2Rad = _degreesToRadians(lon2);

    // 計算緯度和經度的差值
    final double deltaLat = lat2Rad - lat1Rad;
    final double deltaLon = lon2Rad - lon1Rad;

    // Haversine 公式
    final double a = sin(deltaLat / 2) * sin(deltaLat / 2) +
        cos(lat1Rad) * cos(lat2Rad) * sin(deltaLon / 2) * sin(deltaLon / 2);
    final double c = 2 * atan2(sqrt(a), sqrt(1 - a));

    // 計算距離
    return earthRadius * c;
  }

  /// 檢查是否在指定範圍內（單位：公尺）
  static bool isWithinRadius({
    required double userLatitude,
    required double userLongitude,
    required double targetLatitude,
    required double targetLongitude,
    required double radiusInMeters,
  }) {
    final distance = calculateHaversineDistance(
      userLatitude,
      userLongitude,
      targetLatitude,
      targetLongitude,
    );
    return distance <= radiusInMeters;
  }

  /// 檢查是否在 5 公里範圍內
  static bool isWithin5Km({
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

  /// 將距離格式化為易讀的字符串
  static String formatDistance(double distanceInMeters) {
    if (distanceInMeters < 1000) {
      // 少於 1 公里，顯示公尺
      return '${distanceInMeters.round()} 公尺';
    } else if (distanceInMeters < 10000) {
      // 1-10 公里，顯示小數點後 1 位
      return '${(distanceInMeters / 1000).toStringAsFixed(1)} 公里';
    } else {
      // 10 公里以上，顯示整數
      return '${(distanceInMeters / 1000).round()} 公里';
    }
  }

  /// 將角度轉換為弧度
  static double _degreesToRadians(double degrees) {
    return degrees * pi / 180;
  }

  /// 將弧度轉換為角度
  static double _radiansToDegrees(double radians) {
    return radians * 180 / pi;
  }

  /// 計算方位角（從點1到點2的方向）
  static double calculateBearing(
    double lat1,
    double lon1,
    double lat2,
    double lon2,
  ) {
    final double lat1Rad = _degreesToRadians(lat1);
    final double lon1Rad = _degreesToRadians(lon1);
    final double lat2Rad = _degreesToRadians(lat2);
    final double lon2Rad = _degreesToRadians(lon2);

    final double deltaLon = lon2Rad - lon1Rad;

    final double y = sin(deltaLon) * cos(lat2Rad);
    final double x = cos(lat1Rad) * sin(lat2Rad) -
        sin(lat1Rad) * cos(lat2Rad) * cos(deltaLon);

    double bearing = atan2(y, x);
    bearing = _radiansToDegrees(bearing);
    bearing = (bearing + 360) % 360; // 轉換為 0-360 度

    return bearing;
  }

  /// 計算兩個坐標點之間的中點
  static Map<String, double> calculateMidpoint(
    double lat1,
    double lon1,
    double lat2,
    double lon2,
  ) {
    final double lat1Rad = _degreesToRadians(lat1);
    final double lon1Rad = _degreesToRadians(lon1);
    final double lat2Rad = _degreesToRadians(lat2);
    final double lon2Rad = _degreesToRadians(lon2);

    final double bx = cos(lat2Rad) * cos(lon2Rad - lon1Rad);
    final double by = cos(lat2Rad) * sin(lon2Rad - lon1Rad);

    final double midLatRad = atan2(
      sin(lat1Rad) + sin(lat2Rad),
      sqrt((cos(lat1Rad) + bx) * (cos(lat1Rad) + bx) + by * by),
    );

    final double midLonRad = lon1Rad + atan2(by, cos(lat1Rad) + bx);

    return {
      'latitude': _radiansToDegrees(midLatRad),
      'longitude': _radiansToDegrees(midLonRad),
    };
  }

  /// 計算多個坐標點的中心點
  static Map<String, double> calculateCenterPoint(
    List<Map<String, double>> coordinates,
  ) {
    if (coordinates.isEmpty) {
      throw ArgumentError('坐標列表不能為空');
    }

    double sumX = 0;
    double sumY = 0;
    double sumZ = 0;

    for (final coord in coordinates) {
      final double latRad = _degreesToRadians(coord['latitude']!);
      final double lonRad = _degreesToRadians(coord['longitude']!);

      sumX += cos(latRad) * cos(lonRad);
      sumY += cos(latRad) * sin(lonRad);
      sumZ += sin(latRad);
    }

    final double avgX = sumX / coordinates.length;
    final double avgY = sumY / coordinates.length;
    final double avgZ = sumZ / coordinates.length;

    final double centerLonRad = atan2(avgY, avgX);
    final double centerLatRad = atan2(avgZ, sqrt(avgX * avgX + avgY * avgY));

    return {
      'latitude': _radiansToDegrees(centerLatRad),
      'longitude': _radiansToDegrees(centerLonRad),
    };
  }

  /// 計算多邊形面積（單位：平方公尺）
  static double calculatePolygonArea(List<Map<String, double>> coordinates) {
    if (coordinates.length < 3) {
      return 0;
    }

    double area = 0;
    final int n = coordinates.length;

    for (int i = 0; i < n; i++) {
      final Map<String, double> current = coordinates[i];
      final Map<String, double> next = coordinates[(i + 1) % n];

      final double lat1Rad = _degreesToRadians(current['latitude']!);
      final double lon1Rad = _degreesToRadians(current['longitude']!);
      final double lat2Rad = _degreesToRadians(next['latitude']!);
      final double lon2Rad = _degreesToRadians(next['longitude']!);

      area += (lon2Rad - lon1Rad) * (2 + sin(lat1Rad) + sin(lat2Rad));
    }

    area = area * earthRadius * earthRadius / 2;
    return area.abs();
  }

  /// 將距離轉換為步行時間（分鐘）
  static double estimateWalkingTime(double distanceInMeters) {
    // 假設步行速度為 5 km/h = 83.33 m/min
    const double walkingSpeedMetersPerMinute = 5000 / 60;
    return distanceInMeters / walkingSpeedMetersPerMinute;
  }

  /// 將距離轉換為開車時間（分鐘）
  static double estimateDrivingTime(double distanceInMeters) {
    // 假設開車速度為 40 km/h = 666.67 m/min
    const double drivingSpeedMetersPerMinute = 40000 / 60;
    return distanceInMeters / drivingSpeedMetersPerMinute;
  }
}
