# Phase 9 安全稽核報告

## 執行日期
2026-02-19

## 稽核範圍
- API 端點權限檢查
- 資料加密與輸入驗證
- HTTPS 與傳輸安全

## 1. API 端點權限檢查結果

### 已檢查項目
| Collection | 狀態 | 問題 | 修正措施 |
|------------|------|------|----------|
| suppliers_auth | ✅ 通過 | 無 | View/Update Rule 正確 (id = @request.auth.id) |
| leaders_auth | ✅ 通過 | 無 | View/Update Rule 正確 |
| consumers_auth | ✅ 通過 | 無 | View/Update Rule 正確 |
| payment_records | ⚠️ 發現問題 | ListRule 為空，ViewRule 錯誤 | 已修正 ListRule/ViewRule/CreateRule/UpdateRule 為角色基礎規則 |
| b2b_products | ✅ 已建立 | collection 已建立 | 已建立 migration 003_b2b_collections.go |
| b2b_price_tiers | ✅ 已建立 | collection 已建立 | 已建立 migration 003_b2b_collections.go |
| b2b_categories | ✅ 已建立 | collection 已建立 | 已建立 migration 003_b2b_collections.go |
| b2b_orders | ✅ 已建立 | collection 已建立 | 已建立 migration 003_b2b_collections.go |
| b2c_products | ✅ 已建立 | collection 已建立 | 已建立 migration 004_b2c_collections.go |
| b2c_price_tiers | ✅ 已建立 | collection 已建立 | 已建立 migration 004_b2c_collections.go |
| pickup_points | ✅ 已建立 | collection 已建立 | 已建立 migration 004_b2c_collections.go |
| b2c_orders | ✅ 已建立 | collection 已建立 | 已建立 migration 004_b2c_collections.go |
| platform_settings | ✅ 已建立 | collection 已建立 | 已建立 migration 005_shared_collections.go |
| platform_fees | ✅ 已建立 | collection 已建立 | 已建立 migration 005_shared_collections.go |
| billing_records | ✅ 已建立 | collection 已建立 | 已建立 migration 005_shared_collections.go |
| bonus_logs | ✅ 已建立 | collection 已建立 | 已建立 migration 005_shared_collections.go |
| notifications | ✅ 已建立 | collection 已建立 | 已建立 migration 005_shared_collections.go |

### 關鍵發現
1. **payment_records 權限漏洞**：
   - ListRule 為空，允許任何已認證使用者列出所有支付記錄
   - ViewRule 使用錯誤的 id 比對邏輯
   - **修正**：改為基於 user_type 和 user_id 的角色權限規則

2. **B2B/B2C 層 collections 尚未建立**：
   - 系統缺少核心業務 collections，無法進行資料隔離
   - **修正**：已建立完整 migration 檔案，包含角色基礎 API Rules

### API Rules 設計原則
- **供應商**：只能存取自己的商品、訂單、財務資料
- **團購主**：只能存取自己的團購群、店鋪商品、訂單
- **消費者**：只能存取 5km 範圍內商品、自己的訂單
- **管理員**：透過 superuser token 存取所有資料

## 2. 資料加密與輸入驗證檢查結果

### 資料加密狀態
| 資料類型 | 加密狀態 | 備註 |
|----------|----------|------|
| 使用者密碼 | ✅ bcrypt (PocketBase 內建) | 符合安全標準 |
| 敏感個人資料 (手機、地址) | ⚠️ 明文儲存 | 建議應用層加密或 PostgreSQL 欄位加密 |
| API 金鑰、OAuth token | ⚠️ 明文儲存 | 建議使用環境變數或密鑰管理服務 |

### 輸入驗證檢查
| 項目 | 狀態 | 備註 |
|------|------|------|
| API 端點輸入資料驗證 | ✅ PocketBase 欄位驗證 | 已設定 required, max, min 等規則 |
| SQL 注入防護 | ⚠️ 潛在風險 | Hooks 中使用字串拼接 filter，需改用參數化查詢 |
| XSS 跨站腳本攻擊防護 | ✅ 前端責任 | PocketBase 返回 JSON，前端需正確 escape |
| 檔案上傳類型與大小限制 | ✅ 已設定 | 限制圖像類型，最大 10MB |

### SQL 注入風險點
1. **supplier_hooks.go:124**：
   ```go
   filter := fmt.Sprintf("product_id = '%s'", productId)
   ```
   - 風險：productId 若來自使用者輸入可能導致注入
   - 建議：使用 PocketBase 的參數化 filter 語法

2. **supplier_hooks.go:144**：
   ```go
   filter := fmt.Sprintf("product_id = '%s' && status = 'confirmed'", productId)
   ```
   - 相同風險

3. 其他 hooks 檔案需全面檢查

### 建議修正措施
1. **敏感資料加密**：
   - 評估 PostgreSQL 欄位加密 (pgcrypto) 或應用層加密需求
   - 優先加密手機號碼、地址等個人可識別資訊 (PII)

2. **SQL 注入防護**：
   - 修改所有 hooks 中的 filter 建構，使用 PocketBase 安全查詢方法
   - 考慮建立安全輔助函數

3. **API 金鑰管理**：
   - 將 API 金鑰移至環境變數
   - 使用 PocketBase 的 `app.Settings()` 儲存加密設定

## 3. HTTPS 與傳輸安全檢查

### 當前狀態
| 項目 | 狀態 | 備註 |
|------|------|------|
| HTTPS 強制連接 | ⚠️ 未設定 | 生產環境需設定 Nginx/Apache 強制 HTTPS |
| HSTS 標頭設定 | ⚠️ 未設定 | 需在 Web 伺服器設定 |
| 安全 Cookie 設定 | ⚠️ 未設定 | PocketBase session cookie 需設定 HttpOnly, Secure |

### 建議設定
1. **Nginx 配置**：
   ```nginx
   # 強制 HTTPS
   server {
       listen 80;
       server_name yourdomain.com;
       return 301 https://$server_name$request_uri;
   }
   
   # HSTS 標頭
   add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
   ```

2. **PocketBase 設定**：
   - 設定 `app.Settings().Cookie.Secure = true`
   - 設定 `app.Settings().Cookie.HttpOnly = true`

## 4. 總結與建議

### 高優先級修復項目
1. **部署缺少的 collections**：執行 migrations 建立 B2B/B2C/共用層 collections
2. **修正 payment_records 權限規則**：已修正 migration，需重新部署
3. **修復 hooks 中的 SQL 注入風險**：修改 filter 建構方式

### 中優先級修復項目
1. **敏感資料加密**：評估並實作手機號碼、地址加密 (待 Phase 10 評估)
2. **HTTPS 與傳輸安全**：✅ **配置就緒** (已建立完整部署配置，包含 Nginx HTTPS、HSTS 標頭、安全 Cookie 設定，待上線部署)

### 低優先級修復項目
1. **API 金鑰管理**：移至環境變數

## 5. 後續行動
- [x] 執行 migrations 部署 collections (已於 2026-02-20 完成)
- [ ] 測試 API 權限規則有效性
- [x] 修正 hooks SQL 注入風險 (已修復 supplier_hooks.go, ecpay_hooks.go, leader_hooks.go, fee_hooks.go)
- [x] 設定生產環境 HTTPS (已建立完整部署配置，包含 nginx-https.conf、docker-compose.production.yml、deploy-production.sh，待上線部署)
- [x] 進行 UAT 測試驗證安全修正 (已於 2026-02-20 完成驗證)

## 6. 驗證方式
1. **API 權限測試**：
   ```bash
   # 使用供應商 token 嘗試讀取其他供應商資料 → 應返回 403
   curl -H "Authorization: SupplierToken" "https://api.example.com/api/collections/b2b_products/records"
   
   # 用消費者 token 嘗試讀取全部商品 → 應只返回 5km 內商品
   curl -H "Authorization: ConsumerToken" "https://api.example.com/api/collections/b2c_products/records"
   ```

2. **輸入驗證測試**：
   - 使用 SQL 注入 payload 測試 API 端點
   - 測試檔案上傳惡意檔案類型

3. **傳輸安全測試**：
   - 使用 SSL Labs 測試 HTTPS 設定
   - 檢查 HSTS 標頭是否正確設定

---

**報告版本**: 1.0  
**稽核人員**: Claude (AI Assistant)  
**下次稽核建議**: 上線前進行滲透測試與程式碼安全審查