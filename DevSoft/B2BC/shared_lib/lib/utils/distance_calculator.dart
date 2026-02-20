import 'dart:math';

class DistanceCalculator {
  static const double earthRadiusKm = 6371.0;
  static const double earthRadiusMiles = 3958.8;

  /// 使用 Haversine 公式計算兩點之間的距離（單位：公里）
  static double calculateDistance(
    double lat1,
    double lon1,
    double lat2,
    double lon2,
  ) {
    final dLat = _toRadians(lat2 - lat1);
    final dLon = _toRadians(lon2 - lon1);

    final a = sin(dLat / 2) * sin(dLat / 2) +
        cos(_toRadians(lat1)) *
            cos(_toRadians(lat2)) *
            sin(dLon / 2) *
            sin(dLon / 2);

    final c = 2 * atan2(sqrt(a), sqrt(1 - a));
    return earthRadiusKm * c;
  }

  /// 計算距離並返回格式化字串
  static String formatDistance(
    double lat1,
    double lon1,
    double lat2,
    double lon2, {
    bool useMeters = false,
  }) {
    final distanceKm = calculateDistance(lat1, lon1, lat2, lon2);

    if (useMeters && distanceKm < 1) {
      final distanceM = (distanceKm * 1000).round();
      return '${distanceM}m';
    } else if (distanceKm < 1) {
      final distanceM = (distanceKm * 1000).round();
      return '${distanceM} 公尺';
    } else if (distanceKm < 10) {
      return '${distanceKm.toStringAsFixed(1)} 公里';
    } else {
      return '${distanceKm.round()} 公里';
    }
  }

  /// 檢查兩點是否在指定範圍內
  static bool isWithinRadius(
    double lat1,
    double lon1,
    double lat2,
    double lon2,
    double radiusKm,
  ) {
    return calculateDistance(lat1, lon1, lat2, lon2) <= radiusKm;
  }

  /// 計算多個點之間的總距離
  static double calculateTotalDistance(List<LatLng> points) {
    if (points.length < 2) return 0.0;

    double totalDistance = 0.0;
    for (int i = 0; i < points.length - 1; i++) {
      totalDistance += calculateDistance(
        points[i].latitude,
        points[i].longitude,
        points[i + 1].latitude,
        points[i + 1].longitude,
      );
    }
    return totalDistance;
  }

  /// 尋找最近的點
  static LatLngResult findNearestPoint(
    double referenceLat,
    double referenceLon,
    List<LatLng> points,
  ) {
    if (points.isEmpty) {
      return LatLngResult(index: -1, distance: 0.0, point: const LatLng(0, 0));
    }

    int nearestIndex = 0;
    double nearestDistance = calculateDistance(
      referenceLat,
      referenceLon,
      points[0].latitude,
      points[0].longitude,
    );

    for (int i = 1; i < points.length; i++) {
      final distance = calculateDistance(
        referenceLat,
        referenceLon,
        points[i].latitude,
        points[i].longitude,
      );

      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = i;
      }
    }

    return LatLngResult(
      index: nearestIndex,
      distance: nearestDistance,
      point: points[nearestIndex],
    );
  }

  /// 將度數轉換為弧度
  static double _toRadians(double degrees) {
    return degrees * pi / 180;
  }

  /// 將弧度轉換為度數
  static double _toDegrees(double radians) {
    return radians * 180 / pi;
  }

  /// 計算方位角（從點1到點2）
  static double calculateBearing(
    double lat1,
    double lon1,
    double lat2,
    double lon2,
  ) {
    final lat1Rad = _toRadians(lat1);
    final lat2Rad = _toRadians(lat2);
    final dLonRad = _toRadians(lon2 - lon1);

    final y = sin(dLonRad) * cos(lat2Rad);
    final x = cos(lat1Rad) * sin(lat2Rad) -
        sin(lat1Rad) * cos(lat2Rad) * cos(dLonRad);

    final bearingRad = atan2(y, x);
    return (_toDegrees(bearingRad) + 360) % 360;
  }

  /// 根據距離和方位角計算目的地點
  static LatLng calculateDestination(
    double lat,
    double lon,
    double distanceKm,
    double bearingDegrees,
  ) {
    final latRad = _toRadians(lat);
    final lonRad = _toRadians(lon);
    final bearingRad = _toRadians(bearingDegrees);
    final angularDistance = distanceKm / earthRadiusKm;

    final destLatRad = asin(
      sin(latRad) * cos(angularDistance) +
          cos(latRad) * sin(angularDistance) * cos(bearingRad),
    );

    final destLonRad = lonRad +
        atan2(
          sin(bearingRad) * sin(angularDistance) * cos(latRad),
          cos(angularDistance) - sin(latRad) * sin(destLatRad),
        );

    return LatLng(
      _toDegrees(destLatRad),
      _toDegrees(destLonRad),
    );
  }

  /// 計算兩點之間的估計行車時間（假設平均時速 40km/h）
  static Duration estimateTravelTime(
    double lat1,
    double lon1,
    double lat2,
    double lon2, {
    double averageSpeedKmh = 40.0,
  }) {
    final distance = calculateDistance(lat1, lon1, lat2, lon2);
    final hours = distance / averageSpeedKmh;
    return Duration(minutes: (hours * 60).round());
  }

  /// 格式化行車時間
  static String formatTravelTime(Duration duration) {
    if (duration.inHours > 0) {
      return '${duration.inHours} 小時 ${duration.inMinutes % 60} 分鐘';
    } else {
      return '${duration.inMinutes} 分鐘';
    }
  }
}

class LatLng {
  final double latitude;
  final double longitude;

  const LatLng(this.latitude, this.longitude);
}

class LatLngResult {
  final int index;
  final double distance;
  final LatLng point;

  const LatLngResult({
    required this.index,
    required this.distance,
    required this.point,
  });
}
