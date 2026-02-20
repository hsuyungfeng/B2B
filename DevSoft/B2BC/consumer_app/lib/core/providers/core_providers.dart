import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:consumer_app/features/location/providers/location_provider.dart';

// 主題模式 Provider
final themeModeProvider = StateProvider<ThemeMode>((ref) => ThemeMode.system);

// 認證狀態 Provider
final authProvider = StateProvider<AuthState>((ref) => AuthState.initial());

// 位置服務 Provider (使用新的位置服務)
final locationServiceProvider = locationProvider;

// 購物車 Provider
final cartProvider = StateNotifierProvider<CartNotifier, CartState>((ref) {
  return CartNotifier();
});

// 認證狀態類別
class AuthState {
  final bool isAuthenticated;
  final String? userId;
  final String? userType;
  final String? token;

  const AuthState({
    required this.isAuthenticated,
    this.userId,
    this.userType,
    this.token,
  });

  factory AuthState.initial() => const AuthState(
        isAuthenticated: false,
        userId: null,
        userType: null,
        token: null,
      );

  AuthState copyWith({
    bool? isAuthenticated,
    String? userId,
    String? userType,
    String? token,
  }) {
    return AuthState(
      isAuthenticated: isAuthenticated ?? this.isAuthenticated,
      userId: userId ?? this.userId,
      userType: userType ?? this.userType,
      token: token ?? this.token,
    );
  }
}

// 購物車狀態
class CartState {
  final List<CartItem> items;
  final double totalAmount;

  const CartState({
    required this.items,
    required this.totalAmount,
  });

  factory CartState.initial() => const CartState(
        items: [],
        totalAmount: 0.0,
      );

  CartState copyWith({
    List<CartItem>? items,
    double? totalAmount,
  }) {
    return CartState(
      items: items ?? this.items,
      totalAmount: totalAmount ?? this.totalAmount,
    );
  }

  int get totalItems => items.fold(0, (sum, item) => sum + item.quantity);
}

class CartItem {
  final String productId;
  final String productTitle;
  final double price;
  final int quantity;
  final String? imageUrl;

  const CartItem({
    required this.productId,
    required this.productTitle,
    required this.price,
    required this.quantity,
    this.imageUrl,
  });

  double get subtotal => price * quantity;
}

// 購物車 Notifier
class CartNotifier extends StateNotifier<CartState> {
  CartNotifier() : super(CartState.initial());

  void addItem(CartItem item) {
    final existingIndex =
        state.items.indexWhere((i) => i.productId == item.productId);

    if (existingIndex >= 0) {
      // 更新現有項目數量
      final updatedItems = List<CartItem>.from(state.items);
      final existingItem = updatedItems[existingIndex];
      updatedItems[existingIndex] = CartItem(
        productId: existingItem.productId,
        productTitle: existingItem.productTitle,
        price: existingItem.price,
        quantity: existingItem.quantity + item.quantity,
        imageUrl: existingItem.imageUrl,
      );

      state = state.copyWith(
        items: updatedItems,
        totalAmount: _calculateTotal(updatedItems),
      );
    } else {
      // 新增項目
      final updatedItems = [...state.items, item];
      state = state.copyWith(
        items: updatedItems,
        totalAmount: _calculateTotal(updatedItems),
      );
    }
  }

  void removeItem(String productId) {
    final updatedItems =
        state.items.where((item) => item.productId != productId).toList();
    state = state.copyWith(
      items: updatedItems,
      totalAmount: _calculateTotal(updatedItems),
    );
  }

  void updateQuantity(String productId, int quantity) {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }

    final updatedItems = state.items.map((item) {
      if (item.productId == productId) {
        return CartItem(
          productId: item.productId,
          productTitle: item.productTitle,
          price: item.price,
          quantity: quantity,
          imageUrl: item.imageUrl,
        );
      }
      return item;
    }).toList();

    state = state.copyWith(
      items: updatedItems,
      totalAmount: _calculateTotal(updatedItems),
    );
  }

  void clearCart() {
    state = CartState.initial();
  }

  double _calculateTotal(List<CartItem> items) {
    return items.fold(0.0, (sum, item) => sum + item.subtotal);
  }
}
