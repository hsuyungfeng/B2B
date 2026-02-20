import '../models/price_tier.dart';

/// 價格計算工具
class PriceCalculator {
  /// 根據總訂購量找到對應的階梯價格
  static double calculateTierPrice(List<PriceTier> tiers, int totalQuantity) {
    if (tiers.isEmpty) return 0;

    // 排序：數量由大到小
    final sorted = [...tiers]
      ..sort((a, b) => b.minQuantity.compareTo(a.minQuantity));

    for (final tier in sorted) {
      if (totalQuantity >= tier.minQuantity) {
        return tier.tierPrice;
      }
    }

    // 未達任何門檻，取最高價（最小數量門檻）
    return tiers
        .reduce((a, b) => a.minQuantity < b.minQuantity ? a : b)
        .tierPrice;
  }

  /// 計算差價退款 (結標時使用)
  static double calculateRefund(
      double paidPrice, double finalPrice, int quantity) {
    final diff = paidPrice - finalPrice;
    return diff > 0 ? diff * quantity : 0;
  }

  /// 計算獲利率
  static double calculateProfitRate(double retailPrice, double wholesalePrice) {
    if (wholesalePrice <= 0) return 0;
    return ((retailPrice - wholesalePrice) / wholesalePrice) * 100;
  }

  /// 計算平台手續費
  static double calculatePlatformFee(double orderTotal, double feeRate) {
    return orderTotal * feeRate;
  }

  /// 計算稅金 (假設 5% 營業稅)
  static double calculateTax(double amount, {double taxRate = 0.05}) {
    return amount * taxRate;
  }

  /// 計算含稅總價
  static double calculateTotalWithTax(double amount, {double taxRate = 0.05}) {
    return amount * (1 + taxRate);
  }

  /// 計算折扣價
  static double calculateDiscountedPrice(
      double originalPrice, double discountRate) {
    return originalPrice * (1 - discountRate);
  }

  /// 計算階梯折扣
  static Map<int, double> calculateTierDiscounts(
      double basePrice, List<int> quantityTiers, List<double> discountRates) {
    final result = <int, double>{};

    for (var i = 0; i < quantityTiers.length; i++) {
      final tier = quantityTiers[i];
      final discountRate = i < discountRates.length ? discountRates[i] : 0;
      result[tier] = basePrice * (1 - discountRate);
    }

    return result;
  }

  /// 格式化價格
  static String formatPrice(double price, {String currency = 'NT\$'}) {
    return '$currency${price.toStringAsFixed(2)}';
  }

  /// 計算平均價格
  static double calculateAveragePrice(List<double> prices) {
    if (prices.isEmpty) return 0;
    final sum = prices.reduce((a, b) => a + b);
    return sum / prices.length;
  }

  /// 計算價格範圍
  static Map<String, double> calculatePriceRange(List<double> prices) {
    if (prices.isEmpty) return {'min': 0, 'max': 0, 'avg': 0};

    final min = prices.reduce((a, b) => a < b ? a : b);
    final max = prices.reduce((a, b) => a > b ? a : b);
    final avg = calculateAveragePrice(prices);

    return {'min': min, 'max': max, 'avg': avg};
  }
}
