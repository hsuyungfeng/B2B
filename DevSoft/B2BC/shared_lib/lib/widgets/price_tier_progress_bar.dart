import 'package:flutter/material.dart';

import '../models/price_tier.dart';

class PriceTierProgressBar extends StatelessWidget {
  final List<PriceTier> tiers;
  final int currentTotal;
  final int capacity;

  const PriceTierProgressBar({
    super.key,
    required this.tiers,
    required this.currentTotal,
    required this.capacity,
  });

  @override
  Widget build(BuildContext context) {
    if (tiers.isEmpty) return const SizedBox.shrink();

    final sortedTiers = List<PriceTier>.from(tiers)
      ..sort((a, b) => a.minQuantity.compareTo(b.minQuantity));

    final currentTierIndex = _getCurrentTierIndex(sortedTiers);
    final nextTier = currentTierIndex < sortedTiers.length - 1
        ? sortedTiers[currentTierIndex + 1]
        : null;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          '價格階梯進度',
          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.bold,
              ),
        ),
        const SizedBox(height: 12),
        ...sortedTiers.asMap().entries.map((entry) {
          final index = entry.key;
          final tier = entry.value;
          final isActive = index <= currentTierIndex;
          final isNext = index == currentTierIndex + 1;
          final progress =
              _calculateProgress(tier.minQuantity, nextTier?.minQuantity);

          return _buildTierRow(
            context,
            tier: tier,
            isActive: isActive,
            isNext: isNext,
            progress: progress,
          );
        }),
      ],
    );
  }

  int _getCurrentTierIndex(List<PriceTier> sortedTiers) {
    for (int i = sortedTiers.length - 1; i >= 0; i--) {
      if (currentTotal >= sortedTiers[i].minQuantity) {
        return i;
      }
    }
    return -1;
  }

  double _calculateProgress(int currentAmount, int? nextAmount) {
    if (nextAmount == null) return 1.0;

    final prevAmount = currentTotal > 0
        ? (sortedTiers.where((t) => t.minQuantity < nextAmount).isNotEmpty
            ? sortedTiers
                .where((t) => t.minQuantity < nextAmount)
                .reduce((a, b) => a.minQuantity > b.minQuantity ? a : b)
                .minQuantity
            : 0)
        : 0;

    final range = nextAmount - prevAmount;
    final progress = (currentTotal - prevAmount) / range;
    return progress.clamp(0.0, 1.0);
  }

  List<PriceTier> get sortedTiers => List<PriceTier>.from(tiers)
    ..sort((a, b) => a.minQuantity.compareTo(b.minQuantity));

  Widget _buildTierRow(
    BuildContext context, {
    required PriceTier tier,
    required bool isActive,
    required bool isNext,
    required double progress,
  }) {
    final isReached = currentTotal >= tier.minQuantity;
    final unitPrice = tier.minQuantity > 0
        ? tier.tierPrice / tier.minQuantity
        : tier.tierPrice;

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 24,
                height: 24,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: isReached ? Colors.green : Colors.grey[300],
                ),
                child: Icon(
                  isReached ? Icons.check : Icons.flag,
                  size: 14,
                  color: isReached ? Colors.white : Colors.grey[500],
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  '${tier.minQuantity} 件以上',
                  style: TextStyle(
                    fontWeight: isActive ? FontWeight.bold : FontWeight.normal,
                    color: isActive ? Colors.black : Colors.grey[600],
                  ),
                ),
              ),
              Text(
                'NT\$${tier.tierPrice.toStringAsFixed(0)}',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 16,
                  color: isActive ? Colors.red : Colors.grey[600],
                ),
              ),
              const SizedBox(width: 4),
              Text(
                '(${unitPrice.toStringAsFixed(0)}/件)',
                style: TextStyle(color: Colors.grey[500], fontSize: 12),
              ),
            ],
          ),
          if (isNext && !isReached) ...[
            const SizedBox(height: 8),
            Row(
              children: [
                const SizedBox(width: 36),
                Expanded(
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(4),
                    child: LinearProgressIndicator(
                      value: progress,
                      backgroundColor: Colors.grey[200],
                      valueColor:
                          AlwaysStoppedAnimation<Color>(Colors.orange[400]!),
                      minHeight: 8,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 4),
            Row(
              children: [
                const SizedBox(width: 36),
                Text(
                  '還差 ${tier.minQuantity - currentTotal} 件',
                  style: TextStyle(color: Colors.orange[600], fontSize: 12),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}
