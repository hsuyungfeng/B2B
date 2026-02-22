import 'package:flutter/material.dart';

class OrderStatusBadge extends StatelessWidget {
  final String status;
  final bool small;

  const OrderStatusBadge({
    super.key,
    required this.status,
    this.small = false,
  });

  @override
  Widget build(BuildContext context) {
    final statusInfo = _getStatusInfo(status);

    return Container(
      padding: small
          ? const EdgeInsets.symmetric(horizontal: 6, vertical: 2)
          : const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: statusInfo.color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(4),
        border: Border.all(color: statusInfo.color.withOpacity(0.3)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (!small)
            Icon(
              statusInfo.icon,
              size: 14,
              color: statusInfo.color,
            ),
          if (!small) const SizedBox(width: 4),
          Text(
            statusInfo.text,
            style: TextStyle(
              fontSize: small ? 10 : 12,
              fontWeight: small ? FontWeight.normal : FontWeight.bold,
              color: statusInfo.color,
            ),
          ),
        ],
      ),
    );
  }

  _StatusInfo _getStatusInfo(String status) {
    switch (status.toLowerCase()) {
      case 'pending':
        return _StatusInfo(
          text: '待確認',
          color: Colors.orange,
          icon: Icons.hourglass_empty,
        );
      case 'confirmed':
        return _StatusInfo(
          text: '已確認',
          color: Colors.blue,
          icon: Icons.check_circle_outline,
        );
      case 'completed':
        return _StatusInfo(
          text: '已完成',
          color: Colors.green,
          icon: Icons.check_circle,
        );
      case 'cancelled':
        return _StatusInfo(
          text: '已取消',
          color: Colors.red,
          icon: Icons.cancel,
        );
      case 'processing':
        return _StatusInfo(
          text: '處理中',
          color: Colors.purple,
          icon: Icons.sync,
        );
      case 'shipped':
        return _StatusInfo(
          text: '已出貨',
          color: Colors.teal,
          icon: Icons.local_shipping,
        );
      case 'delivered':
        return _StatusInfo(
          text: '已送達',
          color: Colors.green,
          icon: Icons.done_all,
        );
      default:
        return _StatusInfo(
          text: status,
          color: Colors.grey,
          icon: Icons.help_outline,
        );
    }
  }
}

class _StatusInfo {
  final String text;
  final Color color;
  final IconData icon;

  _StatusInfo({
    required this.text,
    required this.color,
    required this.icon,
  });
}
