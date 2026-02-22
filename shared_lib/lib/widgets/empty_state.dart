import 'package:flutter/material.dart';

class EmptyState extends StatelessWidget {
  final String title;
  final String? description;
  final IconData icon;
  final Color? iconColor;
  final VoidCallback? onAction;
  final String? actionText;

  const EmptyState({
    super.key,
    required this.title,
    this.description,
    this.icon = Icons.inbox,
    this.iconColor,
    this.onAction,
    this.actionText,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              icon,
              size: 80,
              color: iconColor ??
                  Theme.of(context).colorScheme.primary.withOpacity(0.3),
            ),
            const SizedBox(height: 24),
            Text(
              title,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.bold,
                    color: Colors.grey.shade700,
                  ),
              textAlign: TextAlign.center,
            ),
            if (description != null) ...[
              const SizedBox(height: 12),
              Text(
                description!,
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: Colors.grey.shade600,
                    ),
                textAlign: TextAlign.center,
              ),
            ],
            if (onAction != null && actionText != null) ...[
              const SizedBox(height: 24),
              ElevatedButton(
                onPressed: onAction,
                style: ElevatedButton.styleFrom(
                  backgroundColor: Theme.of(context).colorScheme.primary,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(8),
                  ),
                ),
                child: Text(actionText!),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class NoProductsEmptyState extends StatelessWidget {
  final VoidCallback? onAddProduct;

  const NoProductsEmptyState({super.key, this.onAddProduct});

  @override
  Widget build(BuildContext context) {
    return EmptyState(
      title: '暫無商品',
      description: '目前還沒有任何商品，快來新增第一個商品吧！',
      icon: Icons.shopping_bag_outlined,
      onAction: onAddProduct,
      actionText: '新增商品',
    );
  }
}

class NoOrdersEmptyState extends StatelessWidget {
  final VoidCallback? onBrowseProducts;

  const NoOrdersEmptyState({super.key, this.onBrowseProducts});

  @override
  Widget build(BuildContext context) {
    return EmptyState(
      title: '暫無訂單',
      description: '您還沒有任何訂單記錄，快來選購商品吧！',
      icon: Icons.receipt_long_outlined,
      onAction: onBrowseProducts,
      actionText: '瀏覽商品',
    );
  }
}

class NoSearchResultsEmptyState extends StatelessWidget {
  final String searchQuery;

  const NoSearchResultsEmptyState({
    super.key,
    required this.searchQuery,
  });

  @override
  Widget build(BuildContext context) {
    return EmptyState(
      title: '找不到相關商品',
      description: '搜尋「$searchQuery」沒有找到任何結果，請嘗試其他關鍵字。',
      icon: Icons.search_off,
    );
  }
}

class ErrorEmptyState extends StatelessWidget {
  final String errorMessage;
  final VoidCallback? onRetry;

  const ErrorEmptyState({
    super.key,
    required this.errorMessage,
    this.onRetry,
  });

  @override
  Widget build(BuildContext context) {
    return EmptyState(
      title: '發生錯誤',
      description: errorMessage,
      icon: Icons.error_outline,
      iconColor: Colors.red.shade300,
      onAction: onRetry,
      actionText: '重試',
    );
  }
}
