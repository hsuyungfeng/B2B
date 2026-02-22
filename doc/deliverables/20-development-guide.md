# Gemin 統購雲平台 - 開發者指南

## 📋 概述

本文檔提供 Gemin 統購雲平台的開發環境設置、專案結構、開發工作流程和最佳實踐指南。適用於新加入的開發者、貢獻者和技術團隊成員。

## 🛠️ 開發環境設置

### 1. 系統需求

#### 最低硬體需求
- **記憶體**: 8 GB RAM（建議 16 GB）
- **儲存空間**: 20 GB 可用空間
- **處理器**: 4 核心 CPU（建議 8 核心）

#### 作業系統支援
- **macOS**: 12.0 (Monterey) 或更高版本
- **Windows**: 10 或 11（64位元）
- **Linux**: Ubuntu 20.04 LTS 或更高版本

### 2. 必要軟體安裝

#### 開發工具
| 工具 | 版本要求 | 安裝方式 | 驗證指令 |
|------|----------|----------|----------|
| **Git** | 2.30+ | [官方下載](https://git-scm.com/) | `git --version` |
| **Docker** | 20.10+ | [Docker Desktop](https://www.docker.com/products/docker-desktop) | `docker --version` |
| **Docker Compose** | 2.20+ | 隨 Docker Desktop 安裝 | `docker compose version` |
| **Node.js** | 18.0+ | [Node.js 官網](https://nodejs.org/) | `node --version` |

#### Flutter 開發環境
```bash
# 安裝 Flutter SDK
# macOS/Linux
git clone https://github.com/flutter/flutter.git -b stable ~/flutter
export PATH="$PATH:$HOME/flutter/bin"

# Windows (PowerShell)
# 從 https://flutter.dev/docs/get-started/install/windows 下載

# 驗證安裝
flutter doctor

# 安裝必要工具
flutter precache
```

#### Go 開發環境（後端開發需要）
```bash
# 安裝 Go
# macOS
brew install go

# Linux
sudo apt update
sudo apt install golang-go

# 驗證安裝
go version

# 設置 Go 環境變數
export GOPATH=$HOME/go
export PATH=$PATH:$GOPATH/bin
```

#### Python 環境（測試腳本需要）
```bash
# 安裝 Python 3.10+
# macOS
brew install python@3.10

# Linux
sudo apt update
sudo apt install python3 python3-pip python3-venv

# 驗證安裝
python3 --version
pip3 --version
```

### 3. IDE 與編輯器配置

#### 推薦 IDE
- **VS Code**: [下載連結](https://code.visualstudio.com/)
- **Android Studio**: [下載連結](https://developer.android.com/studio)
- **IntelliJ IDEA**: [下載連結](https://www.jetbrains.com/idea/)

#### VS Code 擴充套件
```json
// .vscode/extensions.json 推薦擴充套件
{
  "recommendations": [
    "Dart-Code.flutter",
    "Dart-Code.dart-code",
    "ms-vscode.vscode-node-azure-pack",
    "ms-azuretools.vscode-docker",
    "ms-vscode.go",
    "ms-python.python",
    "eamodio.gitlens",
    "Gruntfuggly.todo-tree",
    "yzhang.markdown-all-in-one"
  ]
}
```

#### Android Studio 插件
- Flutter Plugin
- Dart Plugin
- Go Plugin（後端開發）

## 📁 專案結構

### 1. 整體目錄結構
```
gemin-platform/
├── backend/                 # 後端服務 (PocketBase + Go)
│   ├── hooks/              # PocketBase Hooks (Go)
│   ├── pb_data/            # PocketBase 資料儲存
│   ├── pb_migrations/      # 資料庫遷移腳本
│   ├── scripts/            # 輔助腳本
│   ├── test_scripts/       # 測試腳本
│   └── docker-compose.yml  # 容器配置
├── supplier_app/           # 供應商端 Flutter 應用
├── leader_app/             # 團購主端 Flutter 應用
├── consumer_app/           # 消費者端 Flutter 應用
├── admin_panel/            # 管理後台 Flutter 應用
├── shared_lib/             # 共享 Dart 程式庫
├── doc/                    # 專案文件
│   └── deliverables/       # 交付文件（本文檔所在）
├── .github/                # GitHub Actions 工作流程
├── melos.yaml              # Dart 專案管理配置
└── ReadMeTw.md             # 部署指南
```

### 2. 後端專案結構
```
backend/
├── hooks/                  # PocketBase Hooks
│   ├── main.go            # Hooks 入口點
│   ├── auth/              # 認證相關 Hooks
│   ├── b2b/               # B2B 業務邏輯 Hooks
│   ├── b2c/               # B2C 業務邏輯 Hooks
│   └── platform/          # 平台通用 Hooks
├── pb_data/               # PocketBase 資料
│   ├── logs/              # 應用程式日誌
│   ├── storage/           # 檔案儲存
│   └── backups/           # 自動備份
├── pb_migrations/         # 資料庫遷移
│   ├── 001_initial.sql    # 初始遷移
│   └── 002_add_indexes.sql # 索引添加
├── scripts/               # 輔助腳本
│   ├── backup.sh          # 備份腳本
│   ├── restore.sh         # 恢復腳本
│   └── setup-env.sh       # 環境設置腳本
├── test_scripts/          # 測試腳本
│   ├── create_test_accounts.py # 測試帳戶創建
│   └── run_uat_test.py    # UAT 測試執行
├── docker-compose.yml     # 開發環境容器配置
├── docker-compose.production.yml # 生產環境配置
├── Dockerfile             # PocketBase 容器化配置
├── nginx.conf             # Nginx 配置
├── nginx-https.conf       # HTTPS Nginx 配置
├── go.mod                 # Go 模組定義
└── go.sum                 # Go 模組鎖定
```

### 3. Flutter 應用結構（以 supplier_app 為例）
```
supplier_app/
├── lib/
│   ├── main.dart          # 應用程式入口點
│   ├── main_updated.dart  # 更新版本入口點
│   ├── core/              # 核心功能
│   │   ├── constants/     # 常數定義
│   │   ├── routes/        # 路由配置
│   │   ├── theme/         # 主題配置
│   │   └── utils/         # 工具函數
│   ├── features/          # 功能模組
│   │   ├── auth/          # 認證功能
│   │   │   ├── data/      # 資料層
│   │   │   ├── domain/    # 領域層
│   │   │   └── presentation/ # 表現層
│   │   ├── products/      # 商品管理
│   │   ├── orders/        # 訂單管理
│   │   ├── dashboard/     # 儀表板
│   │   └── settings/      # 設定功能
│   └── shared/            # 共享組件
├── test/                  # 測試目錄
│   ├── unit/              # 單元測試
│   ├── widget/            # 元件測試
│   └── integration/       # 整合測試
├── android/               # Android 平台代碼
├── ios/                   # iOS 平台代碼
├── web/                   # Web 平台代碼
├── pubspec.yaml           # 依賴配置
├── analysis_options.yaml  # 代碼分析配置
└── README.md              # 應用程式說明
```

## 🚀 本地開發環境設置

### 1. 克隆專案代碼
```bash
# 克隆專案
git clone https://github.com/gemin-platform/gemin-platform.git
cd gemin-platform

# 初始化子模組（如有）
git submodule update --init --recursive
```

### 2. 後端服務啟動

#### 使用 Docker Compose（推薦）
```bash
cd backend

# 複製環境變數檔案
cp .env.example .env
# 編輯 .env 檔案設置本地配置

# 啟動後端服務
docker-compose up -d

# 查看服務狀態
docker-compose ps

# 查看日誌
docker-compose logs -f pocketbase

# 停止服務
docker-compose down
```

#### 手動啟動 PocketBase
```bash
cd backend

# 下載 PocketBase（如尚未下載）
# 從 https://github.com/pocketbase/pocketbase/releases 下載對應版本

# 設置執行權限
chmod +x pocketbase

# 啟動 PocketBase
./pocketbase serve --http=0.0.0.0:8090

# 或使用開發模式（自動重新載入）
./pocketbase serve --dev --http=0.0.0.0:8090
```

### 3. 前端應用啟動

#### 使用 Melos（Monorepo 管理）
```bash
# 安裝 Melos
dart pub global activate melos

# 初始化專案（安裝所有依賴）
melos bootstrap

# 運行所有應用程式的分析
melos analyze

# 運行所有測試
melos test

# 啟動特定應用程式（例如供應商端）
cd supplier_app
flutter run
```

#### 單個應用程式開發
```bash
# 進入應用程式目錄
cd supplier_app

# 安裝依賴
flutter pub get

# 生成程式碼（如有需要）
flutter pub run build_runner build --delete-conflicting-outputs

# 啟動開發伺服器
flutter run

# 指定平台
flutter run -d chrome      # Web
flutter run -d android     # Android
flutter run -d ios         # iOS (需要 macOS)
```

### 4. 資料庫設置與管理

#### 初始化資料庫
```bash
cd backend

# 使用 Docker Compose 初始化
docker-compose exec postgres psql -U gemin -d gemin -c "SELECT 1;"

# 執行遷移腳本
docker-compose exec postgres psql -U gemin -d gemin -f pb_migrations/001_initial.sql
```

#### 資料庫管理工具
- **pgAdmin**: 圖形化 PostgreSQL 管理工具
- **DBeaver**: 跨平台資料庫工具
- **命令行**: `psql` 客戶端

```bash
# 連接資料庫
docker-compose exec postgres psql -U gemin -d gemin

# 常用指令
\dt                    # 列出所有表格
\d+ table_name         # 查看表格結構
\x                     # 切換擴展顯示模式
\q                     # 退出
```

### 5. 開發環境配置驗證

#### 驗證腳本
```bash
# 運行環境驗證腳本
cd backend
python3 scripts/verify_environment.py

# 檢查所有服務狀態
./scripts/check_services.sh
```

#### 健康檢查端點
- **後端健康檢查**: http://localhost:8090/api/health
- **資料庫連線檢查**: http://localhost:8090/api/db-health
- **前端開發伺服器**: http://localhost:8080

## 🔧 開發工作流程

### 1. 分支策略

#### Git 分支模型
```
main (生產環境)
├── develop (開發整合)
│   ├── feature/xxx (功能分支)
│   ├── bugfix/xxx (錯誤修復)
│   ├── hotfix/xxx (熱修復)
│   └── release/xxx (發布準備)
```

#### 分支命名規範
- **功能分支**: `feature/功能名稱-簡述`（例：`feature/user-auth-refactor`）
- **錯誤修復**: `bugfix/問題描述`（例：`bugfix/payment-failed-error`）
- **熱修復**: `hotfix/緊急問題`（例：`hotfix/critical-security-fix`）
- **發布分支**: `release/版本號`（例：`release/v1.2.0`）

### 2. 代碼提交規範

#### 提交訊息格式
```
<類型>(<範圍>): <簡要描述>

<詳細描述>

<相關問題>
```

#### 提交類型
| 類型 | 說明 | 範例 |
|------|------|------|
| **feat** | 新功能 | `feat(auth): 添加雙重驗證功能` |
| **fix** | 錯誤修復 | `fix(payment): 修復付款失敗問題` |
| **docs** | 文件更新 | `docs(api): 更新 API 文件` |
| **style** | 代碼格式 | `style(lint): 修正代碼風格問題` |
| **refactor** | 重構 | `refactor(db): 優化資料庫查詢` |
| **test** | 測試相關 | `test(auth): 添加認證單元測試` |
| **chore** | 雜項任務 | `chore(deps): 更新依賴套件` |

#### 範例提交
```bash
git commit -m "feat(orders): 添加訂單取消功能

- 實現用戶取消訂單功能
- 添加取消原因收集
- 更新訂單狀態流程

Fixes #123"
```

### 3. 代碼審查流程

#### 審查檢查清單
- [ ] 代碼符合風格指南
- [ ] 適當的測試覆蓋率
- [ ] 文件更新（如有需要）
- [ ] 無安全漏洞
- [ ] 性能影響評估
- [ ] 向後相容性

#### Pull Request 模板
```markdown
## 變更描述
[簡要描述此 PR 的變更內容]

## 相關問題
- Fixes #123
- Related to #456

## 測試結果
- [ ] 單元測試通過
- [ ] 整合測試通過
- [ ] 手動測試完成

## 部署注意事項
[部署時需要注意的事項]

## 截圖（如適用）
[UI 變更的截圖]
```

### 4. 持續整合流程

#### GitHub Actions 工作流程
```yaml
# .github/workflows/ci.yml
name: CI
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-dart@v3
      - run: melos bootstrap
      - run: melos analyze
      - run: melos test
```

#### 本地預提交檢查
```bash
# 安裝預提交鉤子
cd backend
pip install pre-commit
pre-commit install

# 運行檢查
pre-commit run --all-files
```

## 🧪 測試指南

### 1. 測試策略分層

#### 測試金字塔
```
        E2E 測試 (10%)
           │
     整合測試 (20%)
           │
    單元測試 (70%)
```

#### 各層測試說明
| 測試類型 | 執行頻率 | 執行環境 | 覆蓋目標 |
|----------|----------|----------|----------|
| **單元測試** | 每次提交 | 本地/CI | 函數、方法、元件 |
| **整合測試** | 每日/PR | CI | 模組整合、API |
| **E2E 測試** | 每週/發布前 | 測試環境 | 完整用戶流程 |

### 2. Flutter 測試

#### 單元測試範例
```dart
import 'package:flutter_test/flutter_test.dart';
import 'package:supplier_app/features/products/domain/product.dart';

void main() {
  group('Product Model Tests', () {
    test('價格計算應正確', () {
      final product = Product(
        basePrice: 100,
        quantity: 5,
      );
      
      expect(product.totalPrice, 500);
      expect(product.withDiscount(0.1), 450);
    });
    
    test('庫存檢查應正確', () {
      final product = Product(
        basePrice: 100,
        quantity: 5,
        stock: 10,
      );
      
      expect(product.hasStock, true);
      expect(product.availableQuantity, 10);
    });
  });
}
```

#### Widget 測試範例
```dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:supplier_app/features/products/presentation/widgets/product_card.dart';

void main() {
  testWidgets('商品卡片應顯示正確資訊', (WidgetTester tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: ProductCard(
          product: Product(
            name: '測試商品',
            price: 100,
            imageUrl: 'test.jpg',
          ),
        ),
      ),
    );
    
    expect(find.text('測試商品'), findsOneWidget);
    expect(find.text('\$100'), findsOneWidget);
  });
}
```

#### 整合測試範例
```dart
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:supplier_app/main.dart' as app;

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  
  testWidgets('完整購物流程測試', (WidgetTester tester) async {
    app.main();
    await tester.pumpAndSettle();
    
    // 登入
    await tester.enterText(find.byKey(Key('email-field')), 'test@example.com');
    await tester.enterText(find.byKey(Key('password-field')), 'password123');
    await tester.tap(find.byKey(Key('login-button')));
    await tester.pumpAndSettle();
    
    // 選擇商品
    await tester.tap(find.text('商品名稱').first);
    await tester.pumpAndSettle();
    
    // 添加到購物車
    await tester.tap(find.text('加入購物車'));
    await tester.pumpAndSettle();
    
    // 結帳
    await tester.tap(find.text('結帳'));
    await tester.pumpAndSettle();
    
    expect(find.text('訂單完成'), findsOneWidget);
  });
}
```

### 3. 後端測試

#### Go 單元測試範例
```go
// backend/hooks/auth/auth_test.go
package auth

import (
    "testing"
    "time"
)

func TestValidateSupplierRegistration(t *testing.T) {
    registration := SupplierRegistration{
        Email:       "test@example.com",
        Password:    "Password123!",
        CompanyName: "測試公司",
        TaxID:       "12345678",
    }
    
    err := ValidateSupplierRegistration(registration)
    if err != nil {
        t.Errorf("驗證失敗: %v", err)
    }
}

func TestCalculateOrderTotal(t *testing.T) {
    order := Order{
        UnitPrice: 150,
        Quantity:  10,
        Discount:  0.1,
    }
    
    total := order.CalculateTotal()
    expected := 1350.0
    
    if total != expected {
        t.Errorf("期望總價 %f，但得到 %f", expected, total)
    }
}
```

#### API 整合測試範例
```python
# backend/test_scripts/test_api_integration.py
import requests
import json

def test_create_order():
    """測試創建訂單 API"""
    base_url = "http://localhost:8090/api"
    
    # 登入獲取 Token
    login_data = {
        "email": "test@example.com",
        "password": "test123"
    }
    
    response = requests.post(f"{base_url}/auth/login", json=login_data)
    token = response.json()["token"]
    
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }
    
    # 創建訂單
    order_data = {
        "product_id": "product_123",
        "quantity": 2,
        "shipping_address": "測試地址"
    }
    
    response = requests.post(
        f"{base_url}/orders",
        headers=headers,
        json=order_data
    )
    
    assert response.status_code == 201
    assert "order_id" in response.json()
    
    print("✅ 訂單創建測試通過")
```

### 4. 測試執行與報告

#### 運行測試
```bash
# Flutter 測試
cd supplier_app
flutter test                    # 運行所有測試
flutter test test/unit/         # 運行單元測試
flutter test --coverage         # 生成覆蓋率報告

# Go 測試
cd backend/hooks
go test ./...                   # 運行所有測試
go test -v ./auth               # 詳細輸出特定套件
go test -coverprofile=coverage.out # 覆蓋率報告

# Python 測試
cd backend/test_scripts
python -m pytest test_api_integration.py -v
```

#### 測試覆蓋率報告
```bash
# 生成 Flutter 覆蓋率報告
cd supplier_app
flutter test --coverage
genhtml coverage/lcov.info -o coverage/html
open coverage/html/index.html

# 生成 Go 覆蓋率報告
cd backend/hooks
go test -coverprofile=coverage.out ./...
go tool cover -html=coverage.out -o coverage.html
open coverage.html
```

## 🐛 除錯與故障排除

### 1. 常見問題解決方案

#### Flutter 開發問題
```bash
# 清除建置快取
flutter clean

# 修復依賴問題
flutter pub cache repair

# 重置 Flutter 狀態
flutter doctor -v

# 檢查套件衝突
flutter pub deps
```

#### 後端服務問題
```bash
# 檢查 PocketBase 日誌
cd backend
tail -f pb_data/logs/error.log

# 檢查資料庫連線
docker-compose exec postgres psql -U gemin -d gemin -c "SELECT 1;"

# 重啟服務
docker-compose restart
```

#### 網路連線問題
```bash
# 檢查服務端口
netstat -tuln | grep -E "8090|5432|6379"

# 測試 API 連線
curl http://localhost:8090/api/health

# 檢查防火牆
sudo ufw status
```

### 2. 日誌管理

#### 日誌級別配置
```yaml
# PocketBase 日誌配置 (pb_data/config.yaml)
logging:
  level: "info"  # debug, info, warn, error
  file: "pb_data/logs/app.log"
  maxSize: 100   # MB
  maxBackups: 10
  maxAge: 30     # 天數
```

#### 日誌查詢指令
```bash
# 查看即時日誌
tail -f backend/pb_data/logs/app.log

# 搜尋錯誤日誌
grep -i "error\|fail" backend/pb_data/logs/app.log | tail -20

# 按時間範圍過濾
sed -n '/2026-02-20 10:00/,/2026-02-20 11:00/p' backend/pb_data/logs/app.log
```

### 3. 性能分析工具

#### Flutter 性能分析
```bash
# 性能追蹤
flutter run --profile

# 記憶體分析
flutter run --trace-skia

# 應用程式大小分析
flutter build appbundle --analyze-size
flutter build apk --analyze-size
```

#### 後端性能分析
```bash
# Go 性能分析
cd backend/hooks
go test -bench=. -benchmem

# PostgreSQL 慢查詢分析
docker-compose exec postgres \
  psql -U gemin -d gemin -c "
  SELECT query, total_time, calls 
  FROM pg_stat_statements 
  ORDER BY total_time DESC 
  LIMIT 10;"
```

## 📚 學習資源

### 1. 官方文件
- **Flutter**: https://flutter.dev/docs
- **Dart**: https://dart.dev/guides
- **Go**: https://golang.org/doc/
- **PocketBase**: https://pocketbase.io/docs/
- **PostgreSQL**: https://www.postgresql.org/docs/
- **Docker**: https://docs.docker.com/

### 2. 內部資源
- **專案 Wiki**: Confluence 專案空間
- **API 文件**: http://localhost:8090/api/docs
- **設計系統**: Figma 設計文件
- **架構決策記錄**: doc/architecture/decisions

### 3. 培訓材料
- **新進開發者培訓**: 內部培訓課程
- **技術分享會錄影**: Teams 頻道
- **代碼審查範例**: GitHub PR 範例
- **最佳實踐指南**: 團隊共享文件

## 📞 支援與協助

### 1. 技術支援管道
- **Slack 頻道**: #gemin-platform-dev
- **GitHub Issues**: 功能請求和錯誤報告
- **團隊會議**: 每日站立會議、技術評審
- **一對一指導**: 資深開發者配對

### 2. 問題回報模板
```markdown
## 問題描述
[簡潔描述問題]

## 環境資訊
- 作業系統: [macOS/Windows/Linux]
- Flutter 版本: [flutter --version]
- Dart 版本: [dart --version]
- Go 版本: [go version]
- Node.js 版本: [node --version]

## 重現步驟
1. [第一步]
2. [第二步]
3. [第三步]

## 預期行為
[期望的正常行為]

## 實際行為
[實際發生的異常行為]

## 相關日誌
[錯誤日誌或截圖]
```

### 3. 緊急聯絡
- **技術主管**: @tech-lead (Slack)
- **架構師**: @architect (Slack)
- **值班工程師**: 查看值班排班表

---

**最後更新**: 2026-02-20  
**文件版本**: 1.0.0  
**適用對象**: 開發者、貢獻者、技術團隊成員

**重要提醒**: 開發過程中如遇問題，請先查閱本文檔和相關文件。如無法解決，及時尋求團隊協助。