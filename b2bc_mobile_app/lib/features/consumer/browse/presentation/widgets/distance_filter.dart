import 'package:flutter/material.dart';

/// 距離篩選元件
class DistanceFilter extends StatefulWidget {
  final double initialDistance;
  final ValueChanged<double> onDistanceChanged;
  final List<double> distanceOptions;

  const DistanceFilter({
    super.key,
    this.initialDistance = 5.0,
    required this.onDistanceChanged,
    this.distanceOptions = const [1.0, 3.0, 5.0, 10.0, 20.0],
  });

  @override
  State<DistanceFilter> createState() => _DistanceFilterState();
}

class _DistanceFilterState extends State<DistanceFilter> {
  late double _selectedDistance;

  @override
  void initState() {
    super.initState();
    _selectedDistance = widget.initialDistance;
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      decoration: BoxDecoration(
        color: Colors.grey[50],
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: Colors.grey[300]!),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(
            children: [
              Icon(Icons.filter_alt, size: 16),
              SizedBox(width: 8),
              Text(
                '距離篩選',
                style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            '搜尋範圍: ${_selectedDistance.toStringAsFixed(1)} 公里',
            style: const TextStyle(fontSize: 14, color: Colors.grey),
          ),
          const SizedBox(height: 8),
          SizedBox(
            height: 40,
            child: ListView.builder(
              scrollDirection: Axis.horizontal,
              itemCount: widget.distanceOptions.length,
              itemBuilder: (context, index) {
                final distance = widget.distanceOptions[index];
                final isSelected = _selectedDistance == distance;
                return Padding(
                  padding: EdgeInsets.only(
                    left: index == 0 ? 0 : 8,
                    right: index == widget.distanceOptions.length - 1 ? 0 : 8,
                  ),
                  child: FilterChip(
                    label: Text('${distance.toStringAsFixed(0)} km'),
                    selected: isSelected,
                    onSelected: (selected) {
                      if (selected) {
                        setState(() {
                          _selectedDistance = distance;
                        });
                        widget.onDistanceChanged(distance);
                      }
                    },
                    selectedColor: Colors.blue[100],
                    backgroundColor: Colors.white,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                      side: BorderSide(
                        color: isSelected ? Colors.blue : Colors.grey[300]!,
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 8),
          Slider(
            value: _selectedDistance,
            min: 1.0,
            max: 20.0,
            divisions: 19,
            label: '${_selectedDistance.toStringAsFixed(1)} km',
            onChanged: (value) {
              setState(() {
                _selectedDistance = value;
              });
            },
            onChangeEnd: (value) {
              widget.onDistanceChanged(value);
            },
          ),
        ],
      ),
    );
  }
}
