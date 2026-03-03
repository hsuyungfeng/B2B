import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import 'package:b2bc_mobile_app/features/location/providers/location_provider.dart';
import 'package:b2bc_mobile_app/features/consumer/browse/providers/browse_provider.dart';
import 'package:b2bc_mobile_app/features/consumer/browse/models/product_with_distance.dart';
import 'package:b2bc_mobile_app/core/models/b2c_product.dart';

/// 地圖視圖頁面 - 顯示附近團購主和商品位置
class MapViewPage extends ConsumerStatefulWidget {
  const MapViewPage({super.key});

  @override
  ConsumerState<MapViewPage> createState() => _MapViewPageState();
}

class _MapViewPageState extends ConsumerState<MapViewPage> {
  GoogleMapController? _mapController;
  final Set<Marker> _markers = {};
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _initializeMap();
    });
  }

  Future<void> _initializeMap() async {
    final locationState = ref.read(locationProvider);
    final browseState = ref.read(browseProvider);

    if (locationState.currentPosition != null) {
      await _updateMarkers(browseState.products);
    }

    setState(() {
      _isLoading = false;
    });
  }

  Future<void> _updateMarkers(List<ProductWithDistance> products) async {
    final locationState = ref.read(locationProvider);
    if (locationState.currentPosition == null) return;

    final markers = <Marker>{};

    // 添加使用者位置標記
    final userPosition = locationState.currentPosition!;
    markers.add(
      Marker(
        markerId: const MarkerId('user_location'),
        position: LatLng(userPosition.latitude, userPosition.longitude),
        icon: BitmapDescriptor.defaultMarkerWithHue(BitmapDescriptor.hueBlue),
        infoWindow: const InfoWindow(title: '您的位置'),
      ),
    );

    // 添加商品位置標記
    for (var i = 0; i < products.length; i++) {
      final product = products[i];
      if (product.leaderLatitude != null && product.leaderLongitude != null) {
        markers.add(
          Marker(
            markerId: MarkerId('product_${product.product.id}_$i'),
            position: LatLng(product.leaderLatitude!, product.leaderLongitude!),
            icon: BitmapDescriptor.defaultMarkerWithHue(
              BitmapDescriptor.hueRed,
            ),
            infoWindow: InfoWindow(
              title: product.product.title,
              snippet: product.distance != null
                  ? '距離: ${(product.distance! / 1000).toStringAsFixed(1)}km'
                  : null,
            ),
            onTap: () {
              _showProductDetails(product.product);
            },
          ),
        );
      }
    }

    setState(() {
      _markers.clear();
      _markers.addAll(markers);
    });

    // 移動地圖到使用者位置
    _mapController?.animateCamera(
      CameraUpdate.newLatLngZoom(
        LatLng(userPosition.latitude, userPosition.longitude),
        12.0,
      ),
    );
  }

  void _showProductDetails(B2CProduct product) {
    showModalBottomSheet(
      context: context,
      builder: (context) {
        return Container(
          padding: const EdgeInsets.all(16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                product.title,
                style: const TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(height: 8),
              if (product.description != null)
                Text(
                  product.description!,
                  style: const TextStyle(color: Colors.grey),
                ),
              const SizedBox(height: 8),
              Text(
                '價格: NT\$${product.retailPrice.toStringAsFixed(0)}',
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                  color: Colors.green,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                '庫存: ${product.capacity - product.totalOrdered} / ${product.capacity}',
                style: const TextStyle(color: Colors.blue),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: ElevatedButton(
                      onPressed: () {
                        Navigator.pop(context);
                        // TODO: 導航到商品詳情頁面
                      },
                      child: const Text('查看詳情'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: ElevatedButton(
                      onPressed: () {
                        Navigator.pop(context);
                        // TODO: 加入購物車
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.orange,
                      ),
                      child: const Text('加入購物車'),
                    ),
                  ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final locationState = ref.watch(locationProvider);
    final browseState = ref.watch(browseProvider);

    if (_isLoading) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }

    if (locationState.currentPosition == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('地圖視圖')),
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.location_off, size: 64, color: Colors.grey),
              const SizedBox(height: 16),
              const Text(
                '無法取得位置資訊',
                style: TextStyle(fontSize: 16, color: Colors.grey),
              ),
              const SizedBox(height: 8),
              TextButton(
                onPressed: () {
                  ref.read(locationProvider.notifier).initialize();
                },
                child: const Text('重新嘗試'),
              ),
            ],
          ),
        ),
      );
    }

    final userPosition = locationState.currentPosition!;

    return Scaffold(
      appBar: AppBar(
        title: const Text('地圖視圖'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () async {
              await ref.read(browseProvider.notifier).refresh();
              await _updateMarkers(browseState.products);
            },
          ),
          IconButton(
            icon: const Icon(Icons.my_location),
            onPressed: () {
              _mapController?.animateCamera(
                CameraUpdate.newLatLngZoom(
                  LatLng(userPosition.latitude, userPosition.longitude),
                  12.0,
                ),
              );
            },
          ),
        ],
      ),
      body: GoogleMap(
        onMapCreated: (controller) {
          _mapController = controller;
        },
        initialCameraPosition: CameraPosition(
          target: LatLng(userPosition.latitude, userPosition.longitude),
          zoom: 12.0,
        ),
        markers: _markers,
        myLocationEnabled: true,
        myLocationButtonEnabled: false,
        compassEnabled: true,
        zoomControlsEnabled: false,
        mapToolbarEnabled: true,
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () {
          Navigator.pop(context);
        },
        child: const Icon(Icons.list),
        tooltip: '返回列表視圖',
      ),
    );
  }
}
