# Gemin 統購雲平台 - 程式碼風格指南

## 📋 概述

本文檔定義 Gemin 統購雲平台的程式碼風格規範和最佳實踐。遵循統一的程式碼風格有助於提高代碼可讀性、可維護性和團隊協作效率。所有開發者必須遵守本規範。

## 🎯 適用範圍

- **前端應用**: Flutter/Dart 代碼（supplier_app, leader_app, consumer_app, admin_panel）
- **共享程式庫**: Dart 代碼（shared_lib）
- **後端服務**: Go 代碼（backend/hooks）
- **配置檔案**: YAML, JSON, Markdown 等
- **腳本**: Bash, Python 腳本

## 🎨 Dart/Flutter 程式碼風格

### 1. 命名規範

#### 檔案與目錄命名
```dart
// 正確
lib/
├── features/
│   ├── auth/
│   │   ├── data/
│   │   ├── domain/
│   │   └── presentation/
│   └── products/
│       ├── product_list_page.dart
│       └── product_detail_page.dart
└── shared/
    ├── widgets/
    │   └── custom_button.dart
    └── utils/
        └── date_formatter.dart

// 檔案命名：使用蛇形命名法（snake_case）
user_profile_page.dart      // 頁面檔案
product_repository.dart     // 資料層檔案
custom_button.dart          // 元件檔案
date_formatter.dart         // 工具檔案
```

#### 類別與類型命名
```dart
// 類別：使用帕斯卡命名法（PascalCase）
class UserProfile {
  // 類別成員
}

class ProductRepositoryImpl implements ProductRepository {
  // 實作類別
}

// 混合（Mixins）：使用 PascalCase 並以 Mixin 結尾
class AnimationMixin {
  // 混合定義
}

// 擴充方法：使用 PascalCase
extension StringExtension on String {
  String get capitalize => // ...
}
```

#### 變數與方法命名
```dart
// 變數：使用駝峰命名法（camelCase）
String userName = 'John Doe';
List<Product> productList = [];
int maxRetryCount = 3;

// 常數：使用大寫蛇形命名法（SCREAMING_SNAKE_CASE）
const MAX_RETRY_COUNT = 3;
const DEFAULT_TIMEOUT = Duration(seconds: 30);
const API_BASE_URL = 'https://api.gemin.com';

// 私有成員：使用底線開頭駝峰命名法
String _privateField = 'secret';
void _privateMethod() {
  // 私有方法
}

// 方法：使用駝峰命名法
Future<void> fetchUserProfile() async {
  // 非同步方法
}

bool isValidEmail(String email) {
  // 返回布林值的方法以 "is"、"has"、"can" 開頭
  return email.contains('@');
}

// 事件處理方法：以 "on" 開頭
void onButtonPressed() {
  // 事件處理
}

// 回調方法：以 "handle" 開頭
void handleLoginSuccess() {
  // 回調處理
}
```

#### 布林變數與方法命名
```dart
// 布林變數：使用 is、has、should、can 等前綴
bool isLoggedIn = false;
bool hasPermission = true;
bool shouldRefresh = true;
bool canEdit = false;

// 布林方法：返回布林值的方法使用描述性名稱
bool isEmailValid(String email) {
  return email.contains('@');
}

bool hasMinimumQuantity(int quantity) {
  return quantity >= 1;
}

bool canUserEdit(User user) {
  return user.role == UserRole.editor;
}
```

### 2. 程式碼格式

#### 縮排與間距
```dart
// 使用 2 個空格縮排（不使用 Tab）
class Example {
  void method() {
    if (condition) {
      // 2 個空格縮排
      doSomething();
    }
  }
}

// 行尾不要有空白字元
// 正確
void method() {
  // 程式碼
}

// 錯誤
void method() {  
  // 程式碼  
}

// 檔案末尾保留一個空行
```

#### 大括號風格
```dart
// Dart/Flutter 標準：K&R 風格
class MyClass {
  void method() {
    if (condition) {
      // 程式碼
    } else {
      // 程式碼
    }
  }
}

// 控制結構：即使只有一行也使用大括號
// 正確
if (condition) {
  doSomething();
}

// 錯誤
if (condition) doSomething();
```

#### 行長限制
```dart
// 每行最多 80 個字元，超過時換行
// 正確
final result = someVeryLongMethodName(
  parameter1,
  parameter2,
  parameter3,
);

// 錯誤
final result = someVeryLongMethodName(parameter1, parameter2, parameter3, parameter4, parameter5);

// 鏈式呼叫換行
userRepository
  .fetchUser(userId)
  .then((user) => updateProfile(user))
  .catchError((error) => handleError(error));
```

#### 導入順序與分組
```dart
// 1. Dart 標準庫
import 'dart:async';
import 'dart:math';

// 2. Flutter 框架
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

// 3. 第三方套件
import 'package:riverpod/riverpod.dart';
import 'package:go_router/go_router.dart';

// 4. 專案內部（絕對路徑）
import 'package:shared_lib/models/user.dart';
import 'package:supplier_app/core/constants/app_constants.dart';

// 5. 專案內部（相對路徑）
import '../models/product.dart';
import '../widgets/product_card.dart';

// 每組之間用空行分隔
// 按字母順序排序每個組內的導入
```

### 3. 註解規範

#### 文件註解（Doc Comments）
```dart
/// 計算訂單總價，包含折扣和稅金。
///
/// [order] 訂單物件，包含商品清單和優惠信息。
/// [applyTax] 是否應用稅金計算，預設為 true。
///
/// 回傳 [double] 總價金額。
/// 
/// 範例：
/// ```dart
/// final order = Order(items: [...]);
/// final total = calculateOrderTotal(order);
/// ```
double calculateOrderTotal(Order order, {bool applyTax = true}) {
  // 實作
}

/// 用戶個人資料類別。
///
/// 儲存用戶的基本資訊和偏好設定。
/// 這個類別用於整個應用程式中的用戶資料管理。
class UserProfile {
  /// 用戶的唯一識別碼。
  final String id;

  /// 用戶的電子郵件地址。
  ///
  /// 必須是有效的電子郵件格式，用於登入和通知。
  final String email;

  /// 創建一個 [UserProfile] 實例。
  ///
  /// [id] 和 [email] 是必要參數。
  /// [preferences] 是可選的用戶偏好設定。
  UserProfile({
    required this.id,
    required this.email,
    this.preferences,
  });
}
```

#### 行內註解
```dart
// 正確：註解在程式碼上方
// 檢查用戶是否有訂閱權限
if (user.hasSubscription) {
  // 授予高級功能存取權
  grantPremiumAccess(user);
}

// 錯誤：註解在行尾（除非非常簡短）
if (user.hasSubscription) grantPremiumAccess(user); // 檢查訂閱

// TODO 註解：標記待辦事項
// TODO(dev-team): 優化這個查詢的性能，目前是 O(n^2)
List<Product> filterProducts(List<Product> products) {
  // 實作
}

// FIXME 註解：標記需要修復的問題
// FIXME: 這個方法在空列表時會拋出異常
int calculateAverage(List<int> numbers) {
  return numbers.reduce((a, b) => a + b) ~/ numbers.length;
}
```

#### 區塊註解
```dart
/*
 * 複雜演算法實作
 * 
 * 這個方法實現了改良的 Dijkstra 演算法，
 * 用於計算供應鏈中的最優路徑。
 * 
 * 注意：
 * - 時間複雜度：O((V+E) log V)
 * - 空間複雜度：O(V)
 * 
 * 參數：
 *   graph: 加權有向圖
 *   source: 起始節點
 *   target: 目標節點
 * 
 * 返回：最短路徑的節點列表
 */
List<Node> findOptimalPath(Graph graph, Node source, Node target) {
  // 實作
}
```

### 4. 類型與空安全

#### 明確類型註釋
```dart
// 正確：對於公開 API 和複雜類型使用明確類型
Future<List<Product>> fetchProducts() async {
  // 非同步方法返回 Future<List<Product>>
}

Map<String, dynamic> toJson() {
  // 明確標註 Map 類型
}

// 可以省略局部變數類型（如果類型明顯）
final name = 'John';  // 明顯是 String
final count = 42;     // 明顯是 int

// 對於複雜表達式，建議明確類型
final List<Product> filteredProducts = products
    .where((p) => p.isAvailable)
    .toList();
```

#### 空安全最佳實踐
```dart
// 使用非空類型（預設）
String userName;  // 編譯錯誤：必須初始化

// 正確：使用可空類型或立即初始化
String? optionalName;  // 可空類型
String userName = '';  // 立即初始化

// 安全存取可空類型
// 使用空值檢查
if (optionalName != null) {
  print(optionalName.length);  // 自動提升為非空類型
}

// 使用空值傳播運算子
final length = optionalName?.length ?? 0;

// 使用空值斷言運算子（僅在確定非空時使用）
final name = optionalName!;  // 可能拋出異常

// 使用 late 關鍵字（延遲初始化）
late final String userName;
void initialize() {
  userName = 'John';  // 必須在使用前初始化
}
```

#### 集合類型註釋
```dart
// 明確指定集合元素類型
List<String> names = ['Alice', 'Bob', 'Charlie'];
Map<String, int> scores = {'Alice': 95, 'Bob': 87};
Set<int> uniqueIds = {1, 2, 3, 4, 5};

// 使用不可變集合
final List<String> immutableNames = const ['Alice', 'Bob'];
final Map<String, int> immutableScores = const {'Alice': 95};

// 使用類型別名增加可讀性
typedef UserId = String;
typedef ProductMap = Map<String, Product>;

final Map<UserId, ProductMap> userProducts = {};
```

### 5. 錯誤處理

#### 異常處理
```dart
// 使用 try-catch 處理可能拋出異常的程式碼
try {
  final user = await userRepository.fetchUser(userId);
  updateUI(user);
} on HttpException catch (e) {
  // 處理特定類型的異常
  showErrorDialog('網路錯誤: ${e.message}');
} on FormatException {
  // 處理格式異常
  showErrorDialog('資料格式錯誤');
} catch (e, stackTrace) {
  // 處理所有其他異常
  logger.error('未知錯誤', e, stackTrace);
  showErrorDialog('發生未知錯誤');
} finally {
  // 清理資源
  isLoading = false;
}

// 使用 Result 類型處理錯誤（如使用 dartz 套件）
Result<User, Failure> result = await userRepository.fetchUser(userId);
result.fold(
  (user) => updateUI(user),
  (failure) => showError(failure.message),
);
```

#### 自定義異常
```dart
/// 應用程式特定的異常基類
abstract class AppException implements Exception {
  final String message;
  final int? code;

  const AppException(this.message, {this.code});

  @override
  String toString() => 'AppException: $message';
}

/// 網路異常
class NetworkException extends AppException {
  const NetworkException(String message, {int? code})
      : super(message, code: code);
}

/// 驗證異常
class ValidationException extends AppException {
  final Map<String, String> errors;

  const ValidationException(
    String message, {
    required this.errors,
    int? code,
  }) : super(message, code: code);
}
```

## 🚀 Go 程式碼風格

### 1. 命名規範

#### 檔案命名
```go
// 使用蛇形命名法（snake_case）
user_service.go       // 服務檔案
order_repository.go   // 儲存庫檔案
auth_middleware.go    // 中介軟體檔案

// 測試檔案：在原始檔案名後加 _test
user_service_test.go  // 測試檔案
```

#### 套件命名
```go
// 套件名使用小寫單字，不使用底線或駝峰
package auth          // 正確
package authentication // 正確（但較長）
package user_auth     // 錯誤：使用底線
package UserAuth      // 錯誤：使用大寫

// 套件名應簡短且有意義
package hooks         // PocketBase hooks
package models        // 資料模型
package utils         // 工具函數
```

#### 函數與方法命名
```go
// 導出函數（公開）：使用帕斯卡命名法
func ValidateUserInput(input UserInput) error {
    // 公開函數
}

// 私有函數：使用駝峰命名法
func validateEmailFormat(email string) bool {
    // 私有函數
}

// 方法接收者命名：使用 1-2 個字母
func (u *User) UpdateProfile(profile Profile) error {
    // 指標接收者
}

func (s Service) CalculateTotal() float64 {
    // 值接收者
}

// 構造函數：使用 New 前綴
func NewUserService(repo UserRepository) *UserService {
    return &UserService{repo: repo}
}

// 返回布林值的函數：使用 Is、Has 前綴
func IsValidEmail(email string) bool {
    return strings.Contains(email, "@")
}

func HasPermission(user User, perm string) bool {
    // 檢查權限
}
```

#### 變數命名
```go
// 導出變數：帕斯卡命名法
var MaxRetryCount = 3
var DefaultTimeout = 30 * time.Second

// 私有變數：駝峰命名法
var maxRetryCount = 3
var defaultConfig = Config{}

// 局部變數：簡短但有意義
ctx := context.Background()  // 上下文
err := doSomething()         // 錯誤
db := database.Connection()  // 資料庫連接

// 循環變數：簡短
for i := 0; i < n; i++ {
    // i 是索引
}

for _, item := range items {
    // item 是循環元素
}
```

### 2. 程式碼格式

#### gofmt 標準
```go
// 所有 Go 程式碼必須使用 gofmt 格式化
// 執行：gofmt -w .

// 正確：符合 gofmt 標準的程式碼
func CalculateOrderTotal(order Order) (float64, error) {
    if order.Items == nil {
        return 0, errors.New("order has no items")
    }
    
    total := 0.0
    for _, item := range order.Items {
        total += item.Price * float64(item.Quantity)
    }
    
    return total * (1 - order.Discount), nil
}
```

#### 縮排與大括號
```go
// 使用 Tab 縮排（不是空格）
func Example() {
    if condition {
        // Tab 縮排
        doSomething()
    }
}

// 大括號位置：左大括號不換行
func Example() {  // 正確
    // 程式碼
}

func Example() 
{  // 錯誤：左大括號換行
    // 程式碼
}
```

#### 導入分組與排序
```go
// 導入分組，空行分隔
import (
    // 標準庫
    "context"
    "fmt"
    "time"
    
    // 第三方庫
    "github.com/gin-gonic/gin"
    "github.com/go-playground/validator/v10"
    
    // 內部套件
    "gemin-platform/backend/models"
    "gemin-platform/backend/utils"
)

// 使用 goimports 自動管理導入
// 執行：goimports -w .
```

### 3. 錯誤處理

#### 錯誤處理模式
```go
// 返回錯誤，讓呼叫者處理
func ProcessOrder(order Order) error {
    if err := validateOrder(order); err != nil {
        return fmt.Errorf("訂單驗證失敗: %w", err)
    }
    
    if err := saveOrder(order); err != nil {
        return fmt.Errorf("儲存訂單失敗: %w", err)
    }
    
    return nil
}

// 錯誤鏈：使用 %w 包裝錯誤
func complexOperation() error {
    if err := step1(); err != nil {
        return fmt.Errorf("步驟1失敗: %w", err)
    }
    
    if err := step2(); err != nil {
        return fmt.Errorf("步驟2失敗: %w", err)
    }
    
    return nil
}

// 自定義錯誤類型
type ValidationError struct {
    Field   string
    Message string
}

func (e ValidationError) Error() string {
    return fmt.Sprintf("欄位 %s 驗證失敗: %s", e.Field, e.Message)
}

// 錯誤檢查
func handleError(err error) {
    var valErr ValidationError
    if errors.As(err, &valErr) {
        // 處理驗證錯誤
        log.Printf("驗證錯誤: %v", valErr)
    }
}
```

### 4. 測試風格

#### 測試函數命名
```go
// 測試函數：Test + 被測試函數名
func TestValidateUser(t *testing.T) {
    // 測試程式碼
}

// 表格驅動測試
func TestCalculateTotal(t *testing.T) {
    tests := []struct {
        name     string
        order    Order
        expected float64
        hasError bool
    }{
        {
            name:     "正常訂單",
            order:    Order{Items: []Item{{Price: 100, Quantity: 2}}},
            expected: 200,
            hasError: false,
        },
        {
            name:     "空訂單",
            order:    Order{Items: []Item{}},
            expected: 0,
            hasError: true,
        },
    }
    
    for _, tt := range tests {
        t.Run(tt.name, func(t *testing.T) {
            total, err := CalculateTotal(tt.order)
            
            if tt.hasError && err == nil {
                t.Errorf("期望錯誤但沒有發生")
            }
            
            if !tt.hasError && err != nil {
                t.Errorf("不期望錯誤但得到: %v", err)
            }
            
            if total != tt.expected {
                t.Errorf("期望總價 %f，但得到 %f", tt.expected, total)
            }
        })
    }
}
```

## 📝 配置檔案風格

### 1. YAML 檔案
```yaml
# 使用 2 個空格縮排
server:
  port: 8090
  host: 0.0.0.0
  
database:
  host: localhost
  port: 5432
  name: gemin
  user: gemin
  
# 複雜結構使用空行分隔
logging:
  level: info
  format: json
  
  file:
    path: /var/log/gemin/app.log
    max_size: 100MB
    max_backups: 10
    
# 列表項目使用連字號
allowed_origins:
  - https://supplier.gemin.com
  - https://leader.gemin.com
  - https://consumer.gemin.com
```

### 2. JSON 檔案
```json
{
  "server": {
    "port": 8090,
    "host": "0.0.0.0"
  },
  "database": {
    "host": "localhost",
    "port": 5432,
    "name": "gemin",
    "user": "gemin"
  },
  "logging": {
    "level": "info",
    "format": "json"
  }
}
```

### 3. Markdown 檔案
```markdown
# 標題使用正確層級

## 二級標題

### 三級標題

- 列表項目使用一致的縮排
- 第二個項目

**粗體文字** 用於強調

*斜體文字* 用於次要強調

> 引用區塊用於重要說明

```dart
// 程式碼區塊標註語言類型
void main() {
  print('Hello World');
}
```

表格使用正確對齊：

| 欄位 | 類型 | 說明 |
|------|------|------|
| id   | int  | 唯一識別碼 |
| name | string | 用戶名稱 |
```

## 🔧 工具與自動化

### 1. 程式碼格式化工具

#### Dart/Flutter
```bash
# 格式化所有 Dart 程式碼
dart format .

# 檢查但不修改
dart format --dry-run .

# 格式化單個目錄
dart format lib/features/

# 使用 Flutter 格式化
flutter format lib/
```

#### Go
```bash
# 格式化 Go 程式碼
gofmt -w .

# 檢查但不修改
gofmt -d .

# 同時管理導入
goimports -w .

# 檢查代碼風格問題
golangci-lint run
```

### 2. 程式碼分析工具

#### Dart 分析
```bash
# 運行靜態分析
dart analyze

# 檢查特定規則
dart analyze --fatal-infos

# 生成分析報告
dart analyze --format=machine > analysis-report.txt
```

#### Flutter 分析
```bash
# Flutter 專用分析
flutter analyze

# 查看詳細結果
flutter analyze --verbose

# 修復可自動修復的問題
dart fix --apply
```

### 3. 預提交檢查
```yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/dnephin/pre-commit-golang
    rev: v0.5.0
    hooks:
      - id: go-fmt
      - id: go-vet
      - id: golangci-lint
  
  - repo: https://github.com/dart-lang/pre-commit
    rev: v1.0.0
    hooks:
      - id: dart-format
      - id: dart-analyze
  
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v4.4.0
    hooks:
      - id: trailing-whitespace
      - id: end-of-file-fixer
      - id: check-yaml
      - id: check-json
```

## 📊 品質指標

### 1. 程式碼覆蓋率目標
- **單元測試**: 最低 80% 行覆蓋率
- **業務邏輯**: 最低 90% 分支覆蓋率
- **關鍵功能**: 100% 路徑覆蓋率

### 2. 靜態分析指標
- **零嚴重級別問題**
- **最多 10 個資訊級別問題**
- **無重複程式碼（超過 20 行）**
- **圈複雜度不超過 15**

### 3. 技術債務追蹤
```markdown
## 技術債務追蹤

### 高優先級
- [ ] 重構複雜的訂單處理邏輯（圈複雜度 25）
- [ ] 優化資料庫查詢（N+1 問題）

### 中優先級  
- [ ] 提取共用工具函數
- [ ] 更新過時的依賴套件

### 低優先級
- [ ] 改進錯誤訊息本地化
- [ ] 添加更多文件註解
```

## 🔄 持續改善

### 1. 程式碼審查檢查清單
- [ ] 符合本風格指南
- [ ] 通過所有靜態分析檢查
- [ ] 有適當的單元測試
- [ ] 文件註解完整
- [ ] 無安全漏洞
- [ ] 性能影響已評估
- [ ] 向後相容性已考慮

### 2. 風格指南更新流程
1. **識別需求**: 發現風格指南不足或過時
2. **提案討論**: 在團隊會議中討論變更
3. **文件更新**: 更新本文檔
4. **團隊通知**: 通知所有開發者
5. **逐步採用**: 給予適應期
6. **強制執行**: 更新 CI/CD 檢查

### 3. 例外情況處理
```markdown
## 風格指南例外申請

**申請人**: [姓名]
**日期**: [YYYY-MM-DD]
**檔案/功能**: [受影響的檔案或功能]

**例外原因**:
[詳細說明為什麼需要例外]

**影響評估**:
- 對代碼庫的影響
- 對團隊的影響  
- 對維護性的影響

**替代方案考慮**:
[考慮過的替代方案及其缺點]

**例外期限**:
- [ ] 臨時例外（指定到期日）
- [ ] 永久例外（需要團隊批准）

**批准**:
- [ ] 技術主管批准
- [ ] 團隊成員共識
```

## 📚 參考資源

### 1. 官方風格指南
- **Dart 風格指南**: https://dart.dev/guides/language/effective-dart/style
- **Flutter 風格指南**: https://flutter.dev/docs/development/tools/formatting
- **Go 程式碼風格**: https://go.dev/doc/effective_go
- **Go 命名約定**: https://github.com/golang/go/wiki/CodeReviewComments

### 2. 工具文件
- **dart format**: https://dart.dev/tools/dart-format
- **gofmt**: https://pkg.go.dev/cmd/gofmt
- **golangci-lint**: https://golangci-lint.run/
- **pre-commit**: https://pre-commit.com/

### 3. 內部資源
- **專案 Wiki**: 團隊內部最佳實踐
- **程式碼審查範例**: GitHub PR 範例
- **培訓材料**: 新進開發者培訓

---

**最後更新**: 2026-02-20  
**文件版本**: 1.0.0  
**適用對象**: 所有開發者、貢獻者

**重要提醒**: 所有新程式碼必須符合本風格指南。現有程式碼應在修改時逐步改善以符合規範。
