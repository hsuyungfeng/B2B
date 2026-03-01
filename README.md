# B2BC 企業對企業團購平台

## 專案概述

B2BC (Business-to-Business Collective) 是一個現代化的企業對企業團購平台，提供完整的電子商務解決方案。平台包含API伺服器、管理後台和行動應用程式，支援企業用戶進行團購交易、訂單管理和供應鏈協作。

## 專案結構

```
B2BC/
├── api-server/          # Node.js + NestJS API 伺服器
├── admin-web/           # Vue.js + Vite 管理後台
├── b2bc_mobile_app/     # Flutter 行動應用程式
├── doc/                 # 專案文檔與測試程式
├── docker/              # Docker 配置與部署文件
├── monitoring/          # 監控系統 (Prometheus + Grafana)
├── scripts/             # 部署與管理腳本
├── test-data/           # 測試數據
├── performance-tests/   # 效能測試
├── init-scripts/        # 初始化腳本
└── monitoring-test/     # 監控測試
```

## 主要功能

### API 伺服器 (`api-server/`)
- RESTful API 服務
- 用戶認證與授權 (JWT)
- 訂單管理系統
- 支付整合
- 供應商管理
- 數據分析與報告

### 管理後台 (`admin-web/`)
- 儀表板與數據可視化
- 用戶與權限管理
- 訂單處理與追蹤
- 庫存管理
- 財務報表

### 行動應用程式 (`b2bc_mobile_app/`)
- Flutter 跨平台應用
- 團購瀏覽與參與
- 訂單追蹤
- 即時通知
- 支付功能

## 快速開始

### 前置需求
- Node.js 18+
- Docker & Docker Compose
- PostgreSQL 14+
- Redis 6+
- Flutter 3.0+ (僅行動應用開發需要)

### 環境設置

1. **複製環境文件**
   ```bash
   cp .env.example .env
   cp .env.production.template .env.production
   ```

2. **啟動開發環境**
   ```bash
   # 啟動資料庫與緩存服務
   docker-compose -f docker/docker-compose.dev.yml up -d
   
   # 安裝依賴
   cd api-server && npm install
   cd ../admin-web && npm install
   
   # 啟動API伺服器
   cd ../api-server && npm run start:dev
   
   # 啟動管理後台
   cd ../admin-web && npm run dev
   ```

3. **構建生產版本**
   ```bash
   # 構建所有服務
   ./scripts/build-all.sh
   
   # 部署到生產環境
   ./scripts/deploy-production.sh
   ```

## 開發指南

### 代碼風格
- API伺服器: ESLint + Prettier
- 管理後台: ESLint + TypeScript
- 行動應用: Dart Analysis

### 測試
```bash
# API伺服器測試
cd api-server && npm test

# 管理後台測試
cd admin-web && npm test

# 行動應用測試
cd b2bc_mobile_app && flutter test
```

### 提交規範
- 使用 Conventional Commits
- 提交前運行測試
- 確保代碼通過 lint 檢查

## 部署

### 開發環境
```bash
docker-compose -f docker/docker-compose.dev.yml up
```

### 生產環境
```bash
# 使用生產配置
docker-compose -f docker/docker-compose.prod.yml up -d

# 或使用部署腳本
./scripts/deploy-production.sh
```

### 監控系統
```bash
# 啟動監控堆疊
docker-compose -f monitoring/docker-compose.monitoring.yml up -d
```

## 環境變數

### 主要配置
- `.env.example` - 開發環境模板
- `.env.production.template` - 生產環境模板
- `.env.production.secure` - 安全配置指南

### 重要變數
```env
# 資料庫
DATABASE_URL=postgresql://user:password@host:5432/database

# Redis
REDIS_URL=redis://:password@host:6379

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d

# API
API_PORT=3000
API_HOST=0.0.0.0
```

## 文檔

所有文檔與測試程式都放置在專案目錄 `doc/` 下：

- `doc/guides/` - 使用指南與教程
- `doc/deployment/` - 部署文檔
- `doc/plans/` - 開發計劃與設計文檔
- `doc/reports/` - 測試報告與分析
- `doc/testing/` - 測試案例與腳本
- `doc/development/` - 開發規範與最佳實踐

## 監控與日誌

### 監控服務
- Prometheus: http://localhost:9090
- Grafana: http://localhost:3001 (admin/admin)
- Alertmanager: http://localhost:9093

### 日誌級別
- `LOG_LEVEL=debug` - 開發環境
- `LOG_LEVEL=info` - 生產環境
- `LOG_LEVEL=error` - 僅錯誤日誌

## 安全配置

### 生產環境安全
1. 使用強密碼生成器產生所有密碼
2. 定期更換密碼（建議每90天）
3. 啟用雙因素認證（2FA）
4. 配置防火牆與網路安全組
5. 定期安全審計

### 敏感數據保護
- 使用環境變數存儲敏感信息
- 不提交 `.env.production` 到版本控制
- 使用加密存儲數據庫密碼
- 啟用HTTPS與SSL/TLS

## 故障排除

### 常見問題
1. **資料庫連接失敗**
   - 檢查 PostgreSQL 服務狀態
   - 驗證環境變數中的連接字符串
   - 確認防火牆設置

2. **Redis 連接問題**
   - 檢查 Redis 服務狀態
   - 驗證密碼配置
   - 檢查網路連接

3. **API 服務無法啟動**
   - 檢查端口是否被佔用
   - 驗證依賴安裝
   - 查看應用日誌

### 日誌位置
- API伺服器: `api-server/logs/`
- 管理後台: 瀏覽器開發者工具
- Docker容器: `docker logs <container-name>`

## 貢獻指南

1. Fork 專案倉庫
2. 創建功能分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 開啟 Pull Request

## 授權

專案採用 MIT 授權 - 查看 [LICENSE](LICENSE) 文件了解詳情。

## 聯繫方式

- 問題回報: [GitHub Issues](https://github.com/your-org/b2bc/issues)
- 文檔: [專案文檔](doc/)
- 郵件: support@b2bc.com

---

**最後更新**: 2025-03-01  
**版本**: 1.0.0  
**狀態**: 生產就緒