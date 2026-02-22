class Validators {
  static String? required(String? value, {String message = '此欄位為必填'}) {
    if (value == null || value.trim().isEmpty) {
      return message;
    }
    return null;
  }

  static String? email(String? value, {String message = '請輸入有效的電子郵件'}) {
    if (value == null || value.isEmpty) return null;

    final emailRegex = RegExp(
      r'^[a-zA-Z0-9.!#$%&’*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$',
    );

    if (!emailRegex.hasMatch(value)) {
      return message;
    }
    return null;
  }

  static String? phone(String? value, {String message = '請輸入有效的手機號碼'}) {
    if (value == null || value.isEmpty) return null;

    final phoneRegex = RegExp(r'^09\d{8}$');

    if (!phoneRegex.hasMatch(value)) {
      return message;
    }
    return null;
  }

  static String? minLength(String? value, int min, {String message = '長度不足'}) {
    if (value == null) return null;

    if (value.length < min) {
      return '$message (至少 $min 個字元)';
    }
    return null;
  }

  static String? maxLength(String? value, int max, {String message = '長度過長'}) {
    if (value == null) return null;

    if (value.length > max) {
      return '$message (最多 $max 個字元)';
    }
    return null;
  }

  static String? password(String? value, {String message = '密碼強度不足'}) {
    if (value == null || value.isEmpty) return null;

    if (value.length < 8) {
      return '$message (至少 8 個字元)';
    }

    final hasUpperCase = RegExp(r'[A-Z]').hasMatch(value);
    final hasLowerCase = RegExp(r'[a-z]').hasMatch(value);
    final hasDigits = RegExp(r'\d').hasMatch(value);
    final hasSpecialChar = RegExp(r'[!@#$%^&*(),.?":{}|<>]').hasMatch(value);

    if (!hasUpperCase || !hasLowerCase || !hasDigits) {
      return '$message (需包含大小寫字母和數字)';
    }

    return null;
  }

  static String? numeric(String? value, {String message = '請輸入數字'}) {
    if (value == null || value.isEmpty) return null;

    if (double.tryParse(value) == null) {
      return message;
    }
    return null;
  }

  static String? integer(String? value, {String message = '請輸入整數'}) {
    if (value == null || value.isEmpty) return null;

    if (int.tryParse(value) == null) {
      return message;
    }
    return null;
  }

  static String? positiveNumber(String? value, {String message = '請輸入正數'}) {
    if (value == null || value.isEmpty) return null;

    final numValue = double.tryParse(value);
    if (numValue == null || numValue <= 0) {
      return message;
    }
    return null;
  }

  static String? url(String? value, {String message = '請輸入有效的網址'}) {
    if (value == null || value.isEmpty) return null;

    final urlRegex = RegExp(
      r'^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$',
    );

    if (!urlRegex.hasMatch(value)) {
      return message;
    }
    return null;
  }

  static String? date(String? value, {String message = '請輸入有效的日期'}) {
    if (value == null || value.isEmpty) return null;

    try {
      DateTime.parse(value);
      return null;
    } catch (e) {
      return message;
    }
  }

  static String? futureDate(String? value, {String message = '請輸入未來的日期'}) {
    if (value == null || value.isEmpty) return null;

    try {
      final date = DateTime.parse(value);
      if (date.isBefore(DateTime.now())) {
        return message;
      }
      return null;
    } catch (e) {
      return '請輸入有效的日期';
    }
  }

  static String? pastDate(String? value, {String message = '請輸入過去的日期'}) {
    if (value == null || value.isEmpty) return null;

    try {
      final date = DateTime.parse(value);
      if (date.isAfter(DateTime.now())) {
        return message;
      }
      return null;
    } catch (e) {
      return '請輸入有效的日期';
    }
  }

  static String? range(String? value, double min, double max,
      {String message = '數值超出範圍'}) {
    if (value == null || value.isEmpty) return null;

    final numValue = double.tryParse(value);
    if (numValue == null || numValue < min || numValue > max) {
      return '$message ($min ~ $max)';
    }
    return null;
  }

  static String? match(String? value, String pattern,
      {String message = '格式不符'}) {
    if (value == null || value.isEmpty) return null;

    final regex = RegExp(pattern);
    if (!regex.hasMatch(value)) {
      return message;
    }
    return null;
  }

  static String? Function(String?) combine(
      List<String? Function(String?)> validators) {
    return (String? value) {
      for (final validator in validators) {
        final error = validator(value);
        if (error != null) {
          return error;
        }
      }
      return null;
    };
  }
}
