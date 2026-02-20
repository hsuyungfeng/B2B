import 'package:flutter/material.dart';

class CreateProductDialog extends StatefulWidget {
  final String? initialTitle;
  final String? initialDescription;
  final double? initialPurchasePrice;
  final double? initialRetailPrice;
  final int? initialStock;
  final bool isEditMode;

  const CreateProductDialog({
    super.key,
    this.initialTitle,
    this.initialDescription,
    this.initialPurchasePrice,
    this.initialRetailPrice,
    this.initialStock,
    this.isEditMode = false,
  });

  @override
  State<CreateProductDialog> createState() => _CreateProductDialogState();
}

class _CreateProductDialogState extends State<CreateProductDialog> {
  final _formKey = GlobalKey<FormState>();
  final _titleController = TextEditingController();
  final _descriptionController = TextEditingController();
  final _purchasePriceController = TextEditingController();
  final _retailPriceController = TextEditingController();
  final _stockController = TextEditingController();
  String? _sourceB2BProductId;
  List<String> _images = [];

  @override
  void initState() {
    super.initState();
    if (widget.initialTitle != null) {
      _titleController.text = widget.initialTitle!;
    }
    if (widget.initialDescription != null) {
      _descriptionController.text = widget.initialDescription!;
    }
    if (widget.initialPurchasePrice != null) {
      _purchasePriceController.text =
          widget.initialPurchasePrice!.toStringAsFixed(0);
    }
    if (widget.initialRetailPrice != null) {
      _retailPriceController.text =
          widget.initialRetailPrice!.toStringAsFixed(0);
    }
    if (widget.initialStock != null) {
      _stockController.text = widget.initialStock!.toString();
    }
  }

  @override
  void dispose() {
    _titleController.dispose();
    _descriptionController.dispose();
    _purchasePriceController.dispose();
    _retailPriceController.dispose();
    _stockController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: Text(widget.isEditMode ? '編輯商品' : '建立新商品'),
      content: Form(
        key: _formKey,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              _buildImagePicker(),
              const SizedBox(height: 16),
              TextFormField(
                controller: _titleController,
                decoration: const InputDecoration(
                  labelText: '商品名稱',
                  border: OutlineInputBorder(),
                  prefixIcon: Icon(Icons.title),
                ),
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return '請輸入商品名稱';
                  }
                  if (value.length < 2) {
                    return '名稱至少需要2個字元';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _descriptionController,
                decoration: const InputDecoration(
                  labelText: '商品描述',
                  border: OutlineInputBorder(),
                  prefixIcon: Icon(Icons.description),
                ),
                maxLines: 3,
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return '請輸入商品描述';
                  }
                  if (value.length < 10) {
                    return '描述至少需要10個字元';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: TextFormField(
                      controller: _purchasePriceController,
                      decoration: const InputDecoration(
                        labelText: '進貨價',
                        border: OutlineInputBorder(),
                        prefixIcon: Icon(Icons.attach_money),
                      ),
                      keyboardType: TextInputType.number,
                      validator: (value) {
                        if (value == null || value.isEmpty) {
                          return '請輸入進貨價';
                        }
                        final price = double.tryParse(value);
                        if (price == null || price <= 0) {
                          return '請輸入有效的價格';
                        }
                        return null;
                      },
                    ),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: TextFormField(
                      controller: _retailPriceController,
                      decoration: const InputDecoration(
                        labelText: '零售價',
                        border: OutlineInputBorder(),
                        prefixIcon: Icon(Icons.monetization_on),
                      ),
                      keyboardType: TextInputType.number,
                      validator: (value) {
                        if (value == null || value.isEmpty) {
                          return '請輸入零售價';
                        }
                        final price = double.tryParse(value);
                        if (price == null || price <= 0) {
                          return '請輸入有效的價格';
                        }
                        final purchasePrice =
                            double.tryParse(_purchasePriceController.text) ?? 0;
                        if (price <= purchasePrice) {
                          return '零售價必須高於進貨價';
                        }
                        return null;
                      },
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _stockController,
                decoration: const InputDecoration(
                  labelText: '庫存量',
                  border: OutlineInputBorder(),
                  prefixIcon: Icon(Icons.inventory),
                ),
                keyboardType: TextInputType.number,
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return '請輸入庫存量';
                  }
                  final stock = int.tryParse(value);
                  if (stock == null || stock < 0) {
                    return '請輸入有效的庫存量';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),
              _buildProfitInfo(),
            ],
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('取消'),
        ),
        ElevatedButton(
          onPressed: _submitForm,
          child: Text(widget.isEditMode ? '更新' : '建立'),
        ),
      ],
    );
  }

  Widget _buildImagePicker() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          '商品圖片 (選填)',
          style: TextStyle(fontSize: 14, fontWeight: FontWeight.w500),
        ),
        const SizedBox(height: 8),
        if (_images.isNotEmpty)
          SizedBox(
            height: 100,
            child: ListView.builder(
              scrollDirection: Axis.horizontal,
              itemCount: _images.length,
              itemBuilder: (context, index) {
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: Stack(
                    children: [
                      ClipRRect(
                        borderRadius: BorderRadius.circular(8),
                        child: Image.network(
                          _images[index],
                          width: 100,
                          height: 100,
                          fit: BoxFit.cover,
                          errorBuilder: (context, error, stackTrace) =>
                              _buildImagePlaceholder(),
                        ),
                      ),
                      Positioned(
                        top: 4,
                        right: 4,
                        child: GestureDetector(
                          onTap: () {
                            setState(() {
                              _images.removeAt(index);
                            });
                          },
                          child: Container(
                            decoration: const BoxDecoration(
                              color: Colors.red,
                              shape: BoxShape.circle,
                            ),
                            padding: const EdgeInsets.all(4),
                            child: const Icon(
                              Icons.close,
                              size: 16,
                              color: Colors.white,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                );
              },
            ),
          ),
        const SizedBox(height: 8),
        GestureDetector(
          onTap: _pickImage,
          child: Container(
            height: 80,
            width: double.infinity,
            decoration: BoxDecoration(
              color: Colors.grey[100],
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: Colors.grey[300]!),
            ),
            child: _images.isEmpty
                ? _buildImagePlaceholder()
                : const Center(
                    child: Text(
                      '點擊添加更多圖片',
                      style: TextStyle(color: Colors.grey),
                    ),
                  ),
          ),
        ),
      ],
    );
  }

  Widget _buildImagePlaceholder() {
    return const Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(Icons.image, size: 40, color: Colors.grey),
          SizedBox(height: 8),
          Text(
            '點擊選擇商品圖片',
            style: TextStyle(color: Colors.grey),
          ),
        ],
      ),
    );
  }

  Widget _buildProfitInfo() {
    final purchasePrice = double.tryParse(_purchasePriceController.text) ?? 0;
    final retailPrice = double.tryParse(_retailPriceController.text) ?? 0;
    final profit = retailPrice - purchasePrice;
    final profitRate = purchasePrice > 0 ? (profit / purchasePrice) * 100 : 0;

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.grey[50],
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: Colors.grey[300]!),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                '單件利潤',
                style: TextStyle(fontSize: 12, color: Colors.grey),
              ),
              Text(
                '\$${profit.toStringAsFixed(0)}',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                  color: profit > 0 ? Colors.green : Colors.red,
                ),
              ),
            ],
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              const Text(
                '利潤率',
                style: TextStyle(fontSize: 12, color: Colors.grey),
              ),
              Text(
                '${profitRate.toStringAsFixed(1)}%',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                  color: profitRate > 0 ? Colors.green : Colors.red,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Future<void> _pickImage() async {
    // 這裡應該實作圖片選擇功能
    // 暫時使用模擬數據
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('圖片選擇功能待實作')),
    );
    setState(() {
      _images.add('https://via.placeholder.com/150');
    });
  }

  void _submitForm() {
    if (_formKey.currentState!.validate()) {
      final result = {
        'title': _titleController.text.trim(),
        'description': _descriptionController.text.trim(),
        'purchasePrice': double.parse(_purchasePriceController.text),
        'retailPrice': double.parse(_retailPriceController.text),
        'stock': int.parse(_stockController.text),
        'sourceB2BProductId': _sourceB2BProductId,
        'images': _images,
      };
      Navigator.of(context).pop(result);
    }
  }
}
