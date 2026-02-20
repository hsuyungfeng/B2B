import 'package:flutter/material.dart';
import 'dart:async';

class CountdownTimer extends StatefulWidget {
  final DateTime endTime;
  final String? title;
  final Color? backgroundColor;
  final Color? textColor;
  final Color? unitColor;
  final bool showDays;
  final bool showHours;
  final bool showMinutes;
  final bool showSeconds;
  final VoidCallback? onTimerEnd;

  const CountdownTimer({
    super.key,
    required this.endTime,
    this.title,
    this.backgroundColor,
    this.textColor,
    this.unitColor,
    this.showDays = true,
    this.showHours = true,
    this.showMinutes = true,
    this.showSeconds = true,
    this.onTimerEnd,
  });

  @override
  State<CountdownTimer> createState() => _CountdownTimerState();
}

class _CountdownTimerState extends State<CountdownTimer> {
  Timer? _timer;
  Duration? _remainingTime;

  @override
  void initState() {
    super.initState();
    _startTimer();
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _startTimer() {
    _updateRemainingTime();

    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      _updateRemainingTime();
    });
  }

  void _updateRemainingTime() {
    final now = DateTime.now();
    final remaining = widget.endTime.difference(now);

    setState(() {
      _remainingTime = remaining.isNegative ? Duration.zero : remaining;
    });

    if (remaining.isNegative || remaining == Duration.zero) {
      _timer?.cancel();
      widget.onTimerEnd?.call();
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_remainingTime == null) {
      return const SizedBox.shrink();
    }

    final days = _remainingTime!.inDays;
    final hours = _remainingTime!.inHours % 24;
    final minutes = _remainingTime!.inMinutes % 60;
    final seconds = _remainingTime!.inSeconds % 60;

    final bgColor = widget.backgroundColor ?? Colors.orange.shade50;
    final textColor = widget.textColor ?? Colors.orange.shade700;
    final unitColor = widget.unitColor ?? Colors.orange.shade700;

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: textColor.withOpacity(0.3)),
      ),
      child: Row(
        children: [
          if (widget.title != null) ...[
            Icon(Icons.timer, color: textColor),
            const SizedBox(width: 8),
            Text(
              widget.title!,
              style: TextStyle(color: textColor),
            ),
            const Spacer(),
          ],
          if (widget.showDays && days > 0)
            _buildTimeUnit(days.toString().padLeft(2, '0'), '天', unitColor),
          if (widget.showHours)
            _buildTimeUnit(hours.toString().padLeft(2, '0'), '時', unitColor),
          if (widget.showMinutes)
            _buildTimeUnit(minutes.toString().padLeft(2, '0'), '分', unitColor),
          if (widget.showSeconds)
            _buildTimeUnit(seconds.toString().padLeft(2, '0'), '秒', unitColor),
        ],
      ),
    );
  }

  Widget _buildTimeUnit(String value, String unit, Color color) {
    return Container(
      margin: const EdgeInsets.only(left: 4),
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(4),
      ),
      child: Text(
        '$value$unit',
        style:
            const TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
      ),
    );
  }
}
