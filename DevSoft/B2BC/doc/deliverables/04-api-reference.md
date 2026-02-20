# Gemin 統購雲平台 - API 參考手冊

## 📖 概述

本文檔提供 Gemin 統購雲平台的完整 API 參考，包含所有 PocketBase 集合的端點、請求格式、響應格式、權限規則和錯誤處理。

## 🔑 認證與授權

### 1. 認證方式

Gemin 平台使用 PocketBase 內建的 JWT 認證系統。所有 API 請求（除公開端點外）需要攜帶有效的認證 token。

#### 取得認證 token

```http
POST /api/collections/{collection}/auth-with-password
Content-Type: application/json

{
  "identity": "user@example.com",
  "password": "your_password"
}
```

**參數說明：**
- `collection`: 認證集合名稱 (`suppliers_auth`, `leaders_auth`, `consumers_auth`)
- `identity`: 使用者識別（email 或 phone）
- `password`: 密碼

**成功響應：**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "record": {
    "id": "user_id_123",
    "email": "user@example.com",
    "name": "User Name",
    "avatar": "filename.jpg"
  }
}
```

#### 使用 token 請求 API

```http
GET /api/collections/b2b_products/records
Authorization: {token}
```

或使用 Cookie（瀏覽器環境）：
```http
GET /api/collections/b2b_products/records
Cookie: pb_auth={token}
```

### 2. 角色與權限

| 角色 | 認證集合 | 可存取資源 |
|------|----------|------------|
| **供應商** | `suppliers_auth` | 自己的商品、訂單、財務資料 |
| **團購主** | `leaders_auth` | 可選購的 B2B 商品、自己的 B2C 商品、訂單 |
| **消費者** | `consumers_auth` | 5km 範圍內商品、自己的訂單 |
| **管理員** | 超級使用者 token | 所有資源 |

### 3. Token 刷新

```http
POST /api/collections/{collection}/auth-refresh
Authorization: {token}
```

## 📊 API 端點參考

### 基礎 URL

```
生產環境: https://api.gemin-platform.com/api/
測試環境: http://localhost:8091/api/
```

### 通用端點格式

所有 PocketBase 集合都支援以下 RESTful 端點：

| 方法 | 端點 | 描述 |
|------|------|------|
| `GET` | `/api/collections/{collection}/records` | 取得記錄列表 |
| `GET` | `/api/collections/{collection}/records/{id}` | 取得單一記錄 |
| `POST` | `/api/collections/{collection}/records` | 創建新記錄 |
| `PATCH` | `/api/collections/{collection}/records/{id}` | 更新記錄 |
| `DELETE` | `/api/collections/{collection}/records/{id}` | 刪除記錄 |

### 查詢參數

| 參數 | 類型 | 描述 | 範例 |
|------|------|------|------|
| `filter` | string | Filter 表達式 | `supplier_id = "abc123"` |
| `sort` | string | 排序欄位 | `-created,name` |
| `expand` | string | 展開關聯欄位 | `supplier_id,category_id` |
| `fields` | string | 選擇返回欄位 | `id,title,price` |
| `page` | number | 頁碼 | `1` |
| `perPage` | number | 每頁記錄數 | `50` |

## 📁 集合詳細 API 參考

### 1. 認證層集合

#### suppliers_auth - 供應商認證

**欄位定義：**
```json
{
  "id": "string (auto)",
  "email": "string (required, unique)",
  "password": "string (required)",
  "company_name": "string (required)",
  "tax_id": "string (required, unique)",
  "address": "string",
  "contact_person": "string",
  "phone": "string",
  "avatar": "file",
  "status": "string (pending, active, suspended)",
  "created": "datetime",
  "updated": "datetime"
}
```

**API 規則：**
- **List**: `id = @request.auth.id` (只能看到自己的記錄)
- **View**: `id = @request.auth.id`
- **Create**: `@request.auth.id = ""` (僅限註冊時)
- **Update**: `id = @request.auth.id`
- **Delete**: 不允許

**端點範例：**

註冊新供應商：
```http
POST /api/collections/suppliers_auth/records
Content-Type: application/json

{
  "email": "supplier@example.com",
  "password": "secure_password_123",
  "passwordConfirm": "secure_password_123",
  "company_name": "Example Supplier Inc.",
  "tax_id": "12345678",
  "contact_person": "John Doe",
  "phone": "0912345678"
}
```

更新供應商資料：
```http
PATCH /api/collections/suppliers_auth/records/{id}
Authorization: {token}
Content-Type: application/json

{
  "company_name": "Updated Company Name",
  "phone": "0922333444"
}
```

#### leaders_auth - 團購主認證

**欄位定義：**
```json
{
  "id": "string (auto)",
  "email": "string (required, unique)",
  "password": "string (required)",
  "name": "string (required)",
  "area": "string",
  "latitude": "number",
  "longitude": "number",
  "radius_km": "number (default: 5)",
  "rating": "number (default: 5.0)",
  "phone": "string",
  "avatar": "file",
  "status": "string (pending, active, suspended)",
  "created": "datetime",
  "updated": "datetime"
}
```

**API 規則：**
- **List**: `id = @request.auth.id`
- **View**: `id = @request.auth.id`
- **Create**: `@request.auth.id = ""`
- **Update**: `id = @request.auth.id`
- **Delete**: 不允許

#### consumers_auth - 消費者認證

**欄位定義：**
```json
{
  "id": "string (auto)",
  "phone": "string (required, unique)",
  "name": "string",
  "address": "string",
  "latitude": "number",
  "longitude": "number",
  "avatar": "file",
  "created": "datetime",
  "updated": "datetime"
}
```

**API 規則：**
- **List**: `id = @request.auth.id`
- **View**: `id = @request.auth.id`
- **Create**: `@request.auth.id = ""`
- **Update**: `id = @request.auth.id`
- **Delete**: 不允許

### 2. B2B 層集合

#### b2b_products - B2B 商品

**欄位定義：**
```json
{
  "id": "string (auto)",
  "supplier_id": "relation (suppliers_auth, required)",
  "title": "string (required)",
  "description": "text",
  "images": "files",
  "base_price": "number (required, min: 0)",
  "capacity": "number (required, min: 1)",
  "total_ordered": "number (default: 0)",
  "status": "string (draft, active, closed, paused)",
  "time_start": "date",
  "time_end": "date",
  "category_id": "relation (b2b_categories)",
  "created": "datetime",
  "updated": "datetime"
}
```

**API 規則：**

| 角色 | List Rule | View Rule | Create Rule | Update Rule |
|------|-----------|-----------|-------------|-------------|
| 供應商 | `supplier_id = @request.auth.id` | 同 List | `@request.auth.id != ""` | `supplier_id = @request.auth.id` |
| 團購主 | `status = 'active'` | 同 List | — | — |
| 消費者 | — | — | — | — |

**端點範例：**

供應商創建商品：
```http
POST /api/collections/b2b_products/records
Authorization: {supplier_token}
Content-Type: application/json

{
  "title": "優質有機蘋果",
  "description": "來自花蓮的有機認證蘋果，甜度高",
  "base_price": 150,
  "capacity": 1000,
  "status": "active",
  "time_start": "2026-03-01 00:00:00",
  "time_end": "2026-03-31 23:59:59"
}
```

團購主查詢可用商品：
```http
GET /api/collections/b2b_products/records?filter=status='active'&expand=supplier_id,category_id&sort=-created&perPage=20
Authorization: {leader_token}
```

#### b2b_price_tiers - B2B 價格階梯

**欄位定義：**
```json
{
  "id": "string (auto)",
  "product_id": "relation (b2b_products, required)",
  "min_quantity": "number (required, min: 1)",
  "max_quantity": "number (min: min_quantity)",
  "unit_price": "number (required, min: 0)",
  "created": "datetime",
  "updated": "datetime"
}
```

**API 規則：**
- **供應商**: 只能存取自己商品的價格階梯
- **團購主**: 只能查看已上架商品的價格階梯
- **消費者**: 不允許存取

#### b2b_categories - B2B 商品分類

**欄位定義：**
```json
{
  "id": "string (auto)",
  "name": "string (required)",
  "parent_id": "relation (self, nullable)",
  "level": "number (1, 2, 3)",
  "created": "datetime",
  "updated": "datetime"
}
```

**API 規則：**
- **所有人**: 可讀取
- **管理員**: 可創建、更新、刪除

#### b2b_orders - B2B 訂單

**欄位定義：**
```json
{
  "id": "string (auto)",
  "product_id": "relation (b2b_products, required)",
  "leader_id": "relation (leaders_auth, required)",
  "quantity": "number (required, min: 1)",
  "unit_price": "number (required, min: 0)",
  "total_amount": "number (required, min: 0)",
  "status": "string (pending, confirmed, shipped, delivered, cancelled)",
  "notes": "text",
  "created": "datetime",
  "updated": "datetime"
}
```

**API 規則：**

| 角色 | List Rule | View Rule | Create Rule | Update Rule |
|------|-----------|-----------|-------------|-------------|
| 供應商 | `product.supplier_id = @request.auth.id` | 同 List | — | `status = 'pending'` |
| 團購主 | `leader_id = @request.auth.id` | 同 List | `@request.auth.id != ""` | `status = 'pending'` |
| 消費者 | — | — | — | — |

**端點範例：**

團購主創建訂單：
```http
POST /api/collections/b2b_orders/records
Authorization: {leader_token}
Content-Type: application/json

{
  "product_id": "product_123",
  "quantity": 50,
  "unit_price": 140,
  "total_amount": 7000,
  "status": "pending",
  "notes": "請週五前送達"
}
```

### 3. B2C 層集合

#### b2c_products - B2C 商品

**欄位定義：**
```json
{
  "id": "string (auto)",
  "leader_id": "relation (leaders_auth, required)",
  "source_b2b_product_id": "relation (b2b_products, nullable)",
  "title": "string (required)",
  "description": "text",
  "images": "files",
  "retail_price": "number (required, min: 0)",
  "capacity": "number (required, min: 1)",
  "total_ordered": "number (default: 0)",
  "status": "string (draft, active, closed, paused)",
  "time_start": "date",
  "time_end": "date",
  "created": "datetime",
  "updated": "datetime"
}
```

**API 規則：**

| 角色 | List Rule | View Rule | Create Rule | Update Rule |
|------|-----------|-----------|-------------|-------------|
| 團購主 | `leader_id = @request.auth.id` | 同 List | `@request.auth.id != ""` | `leader_id = @request.auth.id` |
| 消費者 | `status = 'active'` + 5km 距離過濾 | 同 List | — | — |
| 供應商 | — | — | — | — |

#### b2c_price_tiers - B2C 價格階梯

**欄位定義：**
```json
{
  "id": "string (auto)",
  "product_id": "relation (b2c_products, required)",
  "min_quantity": "number (required, min: 1)",
  "max_quantity": "number (min: min_quantity)",
  "unit_price": "number (required, min: 0)",
  "created": "datetime",
  "updated": "datetime"
}
```

#### pickup_points - 取貨點

**欄位定義：**
```json
{
  "id": "string (auto)",
  "leader_id": "relation (leaders_auth, required)",
  "name": "string (required)",
  "address": "string (required)",
  "latitude": "number",
  "longitude": "number",
  "phone": "string",
  "business_hours": "text",
  "created": "datetime",
  "updated": "datetime"
}
```

**API 規則：**
- **團購主**: 只能存取自己的取貨點
- **消費者**: 可查看所有取貨點

#### b2c_orders - B2C 訂單

**欄位定義：**
```json
{
  "id": "string (auto)",
  "product_id": "relation (b2c_products, required)",
  "consumer_id": "relation (consumers_auth, required)",
  "pickup_point_id": "relation (pickup_points, nullable)",
  "quantity": "number (required, min: 1)",
  "unit_price": "number (required, min: 0)",
  "total_amount": "number (required, min: 0)",
  "status": "string (pending, confirmed, ready_for_pickup, picked_up, cancelled)",
  "notes": "text",
  "created": "datetime",
  "updated": "datetime"
}
```

**API 規則：**

| 角色 | List Rule | View Rule | Create Rule | Update Rule |
|------|-----------|-----------|-------------|-------------|
| 消費者 | `consumer_id = @request.auth.id` | 同 List | `@request.auth.id != ""` | `status = 'pending'` |
| 團購主 | `product.leader_id = @request.auth.id` | 同 List | — | `status in ['confirmed', 'ready_for_pickup']` |
| 供應商 | — | — | — | — |

### 4. 共用層集合

#### platform_settings - 平台設定

**欄位定義：**
```json
{
  "id": "string (auto)",
  "supplier_fee_rate": "number (default: 0.05)",
  "leader_fee_rate": "number (default: 0.03)",
  "consumer_search_radius_km": "number (default: 5)",
  "platform_name": "string",
  "platform_logo": "file",
  "created": "datetime",
  "updated": "datetime"
}
```

**API 規則：**
- **所有人**: 可讀取
- **管理員**: 可更新

#### platform_fees - 平台服務費

**欄位定義：**
```json
{
  "id": "string (auto)",
  "user_type": "string (supplier, leader, consumer)",
  "user_id": "relation (動態關聯)",
  "period": "string (format: YYYY-MM)",
  "total_amount": "number (min: 0)",
  "fee_amount": "number (min: 0)",
  "fee_rate": "number (min: 0)",
  "status": "string (unpaid, billed, paid)",
  "related_orders": "json",
  "billing_id": "relation (billing_records, nullable)",
  "created": "datetime",
  "updated": "datetime"
}
```

**API 規則：**
- **使用者**: 只能存取自己的服務費記錄
- **管理員**: 可存取所有記錄

#### billing_records - 帳單記錄

**欄位定義：**
```json
{
  "id": "string (auto)",
  "user_type": "string (supplier, leader, consumer)",
  "user_id": "relation (動態關聯)",
  "period": "string (format: YYYY-MM)",
  "total_amount": "number (min: 0)",
  "status": "string (unpaid, paid, overdue)",
  "due_date": "date",
  "fee_record_ids": "json",
  "created": "datetime",
  "updated": "datetime"
}
```

#### bonus_logs - 獎金記錄

**欄位定義：**
```json
{
  "id": "string (auto)",
  "user_type": "string (supplier, leader, consumer)",
  "user_id": "relation (動態關聯)",
  "bonus_type": "string (referral, sales, promotion)",
  "amount": "number (min: 0)",
  "description": "text",
  "status": "string (pending, available, paid)",
  "created": "datetime",
  "updated": "datetime"
}
```

#### notifications - 通知

**欄位定義：**
```json
{
  "id": "string (auto)",
  "user_type": "string (supplier, leader, consumer)",
  "user_id": "relation (動態關聯)",
  "title": "string (required)",
  "content": "text",
  "type": "string (system, order, payment, promotion)",
  "is_read": "boolean (default: false)",
  "created": "datetime",
  "updated": "datetime"
}
```

#### payment_records - 支付記錄

**欄位定義：**
```json
{
  "id": "string (auto)",
  "order_id": "relation (動態關聯)",
  "order_type": "string (b2b, b2c)",
  "user_type": "string (supplier, leader, consumer)",
  "user_id": "relation (動態關聯)",
  "amount": "number (min: 0)",
  "payment_method": "string (cash, transfer, ecpay, linepay, applepay, googlepay, credit_card, other)",
  "status": "string (pending, paid, failed, refunded, cancelled)",
  "paid_at": "date (nullable)",
  "transaction_id": "string (max: 100, nullable)",
  "notes": "text (max: 500, nullable)",
  "created": "datetime",
  "updated": "datetime"
}
```

## 🔍 進階查詢範例

### 1. 地理查詢（消費者查詢附近商品）

```http
GET /api/collections/b2c_products/records?
  filter=(status='active') 
  &expand=leader_id
  &fields=id,title,retail_price,leader_id.name,leader_id.latitude,leader_id.longitude
Authorization: {consumer_token}
```

前端需額外過濾：計算消費者與團購主的距離，篩選 5km 內商品。

### 2. 關聯展開多層

```http
GET /api/collections/b2b_orders/records?
  expand=product_id.supplier_id,leader_id
  &filter=product_id.supplier_id.company_name~'有機'
Authorization: {supplier_token}
```

### 3. 分頁與排序

```http
GET /api/collections/b2c_orders/records?
  page=2
  &perPage=10
  &sort=-created,status
  &filter=status!='cancelled'
Authorization: {leader_token}
```

### 4. 複雜過濾條件

```http
GET /api/collections/b2b_products/records?
  filter=(status='active' 
    && time_start<='2026-03-15' 
    && time_end>='2026-03-15'
    && base_price>=100 
    && base_price<=500)
  &sort=base_price
Authorization: {leader_token}
```

## ⚠️ 錯誤處理

### 標準錯誤響應格式

```json
{
  "code": 400,
  "message": "Validation failed",
  "data": {
    "email": {
      "code": "validation_required",
      "message": "Field is required"
    }
  }
}
```

### 常見錯誤碼

| 狀態碼 | 錯誤類型 | 可能原因 |
|--------|----------|----------|
| `400` | Bad Request | 請求格式錯誤、驗證失敗 |
| `401` | Unauthorized | 未提供認證 token、token 無效 |
| `403` | Forbidden | 權限不足、API Rules 拒絕 |
| `404` | Not Found | 資源不存在 |
| `429` | Too Many Requests | 請求頻率過高 |
| `500` | Internal Server Error | 伺服器內部錯誤 |

### 認證錯誤範例

```json
{
  "code": 401,
  "message": "Failed to authenticate.",
  "data": {}
}
```

### 權限錯誤範例

```json
{
  "code": 403,
  "message": "You are not allowed to perform this request.",
  "data": {}
}
```

### 驗證錯誤範例

```json
{
  "code": 400,
  "message": "Failed to create record.",
  "data": {
    "email": {
      "code": "validation_invalid_email",
      "message": "Invalid email address."
    },
    "password": {
      "code": "validation_min_length",
      "message": "Must be at least 8 characters."
    }
  }
}
```

## 📡 即時訂閱 (Realtime)

### WebSocket 連接

```javascript
// 建立 WebSocket 連接
const ws = new WebSocket('wss://api.gemin-platform.com/api/realtime');

// 訂閱集合
ws.send(JSON.stringify({
  "type": "subscribe",
  "collection": "b2b_orders",
  "filter": "product.supplier_id = 'supplier_123'"
}));

// 接收更新
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('Realtime update:', data);
};
```

### 訂閱事件類型

| 事件 | 描述 |
|------|------|
| `create` | 新記錄創建 |
| `update` | 記錄更新 |
| `delete` | 記錄刪除 |

### 即時訂閱範例

訂閱供應商自己的訂單：
```javascript
{
  "type": "subscribe",
  "collection": "b2b_orders",
  "filter": "product.supplier_id = @request.auth.id"
}
```

訂閱團購主自己的 B2C 商品訂單：
```javascript
{
  "type": "subscribe", 
  "collection": "b2c_orders",
  "filter": "product.leader_id = @request.auth.id"
}
```

## 🔄 批次操作

### 批次創建

```http
POST /api/collections/b2b_price_tiers/records
Authorization: {supplier_token}
Content-Type: application/json

[
  {
    "product_id": "product_123",
    "min_quantity": 1,
    "max_quantity": 10,
    "unit_price": 150
  },
  {
    "product_id": "product_123",
    "min_quantity": 11,
    "max_quantity": 50,
    "unit_price": 140
  },
  {
    "product_id": "product_123",
    "min_quantity": 51,
    "unit_price": 130
  }
]
```

### 批次更新

```http
PATCH /api/collections/b2b_products/records
Authorization: {supplier_token}
Content-Type: application/json

{
  "ids": ["prod_1", "prod_2", "prod_3"],
  "data": {
    "status": "active",
    "time_start": "2026-03-01 00:00:00"
  }
}
```

## 📎 檔案上傳

### 上傳單一檔案

```http
POST /api/collections/suppliers_auth/records/{id}
Authorization: {token}
Content-Type: multipart/form-data

avatar=@/path/to/avatar.jpg
```

### 上傳多個檔案

```http
POST /api/collections/b2b_products/records
Authorization: {token}
Content-Type: multipart/form-data

title=商品名稱
description=商品描述
images=@/path/to/image1.jpg
images=@/path/to/image2.jpg
images=@/path/to/image3.jpg
```

### 檔案下載 URL

上傳的檔案可透過以下 URL 存取：
```
https://api.gemin-platform.com/api/files/{collection}/{record_id}/{filename}
```

範例：
```
https://api.gemin-platform.com/api/files/b2b_products/prod_123/apple.jpg
```

## 🧪 測試環境 API

測試環境使用不同的基礎 URL：
- **Base URL**: `http://localhost:8091/api/`
- **管理員 token**: 存於 `/tmp/pocketbase_admin_token.txt`
- **測試帳戶**: 存於 `/tmp/test_accounts.json`

測試環境預設禁用 HTTPS 安全設定，以方便測試。

## 📝 API 版本控制

當前 API 版本：**v1**

版本控制策略：
- URL 路徑版本控制：`/api/v1/collections/...`
- 向下相容性保證
- 廢棄功能提前公告，提供遷移路徑

---

**文件版本**: 1.0.0  
**最後更新**: 2026-02-20  
**API 版本**: v1  
**兼容性**: PocketBase v0.36.3+