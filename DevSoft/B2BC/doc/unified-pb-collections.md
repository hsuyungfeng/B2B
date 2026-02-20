# 統一 PocketBase Schema 設計

基於 GeminPlan.md 第五章，整合兩個專案的 Schema：

## 認證層 (三個獨立 Auth Collection)

| Collection | 來源 | 額外欄位 |
|------------|------|----------|
| `suppliers_auth` | 新建 (參考一企B2B users) | company_name, tax_id, address, contact_person, phone, avatar, status |
| `leaders_auth` | 新建 (參考統購B2C member) | name, area, latitude, longitude, radius_km, rating, phone, avatar, status |
| `consumers_auth` | 新建 | name, address, latitude, longitude, phone, avatar |

## B2B 層 (來自一企B2B 擴展)

| Collection | 來源 | 關鍵變更 |
|------------|------|----------|
| `b2b_products` | 一企B2B/products | 新增 supplier_id (→suppliers_auth) |
| `b2b_price_tiers` | 一企B2B/price_tiers | product_id 改指向 b2b_products |
| `b2b_categories` | 合併 categories_l1/l2/l3 | 改為 name, parent_id, level (1/2/3) 樹狀結構 |
| `b2b_orders` | 一企B2B/orders | 新增 leader_id (→leaders_auth), 移除 user_id |

## B2C 層 (來自統購B2C 擴展)

| Collection | 來源 | 關鍵變更 |
|------------|------|----------|
| `b2c_products` | 統購B2C/product | 新增 leader_id (→leaders_auth), source_b2b_product_id (nullable) |
| `b2c_price_tiers` | 統購B2C/price_tier | product_id 改指向 b2c_products |
| `b2c_orders` | 統購B2C/order | consumer_id (→consumers_auth), pickup_point_id |
| `pickup_points` | 統購B2C/pickup_point | 新增 leader_id (→leaders_auth) |

## 共用層

| Collection | 來源 | 關鍵變更 |
|------------|------|----------|
| `bonus_logs` | 合併兩專案 | 新增 user_type (supplier/leader/consumer), user_id |
| `notifications` | 合併兩專案 | 新增 user_type, user_id |
| `platform_fees` | 新建 | user_type, user_id, period, fee_amount, fee_rate, order_total, status |
| `payment_records` | 新建 | order_id, order_type (b2b/b2c), user_type, user_id, amount, payment_method, status, transaction_id |
| `platform_settings` | 統購B2C/platform_setting | 新增 supplier_fee_rate, leader_fee_rate, consumer_search_radius_km |

## API Rules (資料隔離核心)

| 角色 | Collection | List Rule | View Rule | Create Rule | Update Rule |
|------|-----------|-----------|-----------|-------------|-------------|
| 供應商 | `b2b_products` | `supplier_id = @request.auth.id` | 同 List | `@request.auth.id != ""` | `supplier_id = @request.auth.id` |
| 供應商 | `b2b_orders` | `product.supplier_id = @request.auth.id` | 同 List | — | — |
| 團購主 | `b2b_products` | `status = 'active'` (所有上架商品) | 同 List | — | — |
| 團購主 | `b2c_products` | `leader_id = @request.auth.id` | 同 List | `@request.auth.id != ""` | `leader_id = @request.auth.id` |
| 團購主 | `b2c_orders` | `product.leader_id = @request.auth.id` | 同 List | — | — |
| 消費者 | `b2c_products` | `status = 'active'` + 5km 距離過濾 | 同 List | — | — |
| 消費者 | `b2c_orders` | `consumer_id = @request.auth.id` | 同 List | `@request.auth.id != ""` | — |

## 欄位詳細定義

### suppliers_auth
- email (email, unique)
- password (password)
- company_name (text)
- tax_id (text, unique)
- address (text)
- contact_person (text)
- phone (text)
- avatar (file)
- status (select: pending, active, suspended)

### leaders_auth
- email (email, unique)
- password (password)
- name (text)
- area (text)
- latitude (number)
- longitude (number)
- radius_km (number, default: 5)
- rating (number, default: 5.0)
- phone (text)
- avatar (file)
- status (select: pending, active, suspended)

### consumers_auth
- phone (text, unique)
- name (text)
- address (text)
- latitude (number)
- longitude (number)
- avatar (file)

### b2b_products
- supplier_id (relation: suppliers_auth)
- title (text)
- description (text)
- images (files)
- base_price (number)
- capacity (number)
- total_ordered (number, default: 0)
- status (select: draft, active, closed, paused)
- time_start (date)
- time_end (date)
- category_id (relation: b2b_categories)

### b2c_products
- leader_id (relation: leaders_auth)
- source_b2b_product_id (relation: b2b_products, nullable)
- title (text)
- description (text)
- images (files)
- retail_price (number)
- capacity (number)
- total_ordered (number, default: 0)
- status (select: draft, active, closed, paused)
- time_start (date)
- time_end (date)

### platform_settings
- supplier_fee_rate (number, default: 0.05)
- leader_fee_rate (number, default: 0.03)
- consumer_search_radius_km (number, default: 5)
- platform_name (text)
- platform_logo (file)

### platform_fees
- user_type (select: supplier, leader, consumer)
- user_id (relation: 動態關聯，由 user_type 決定)
- period (text, format: YYYY-MM)
- total_amount (number, min: 0)  # 訂單總額
- fee_amount (number, min: 0)    # 服務費金額
- fee_rate (number, min: 0)      # 費率
- status (select: unpaid, billed, paid)
- related_orders (json, nullable)  # 關聯訂單ID列表
- billing_id (relation: billing_records, nullable)
- created (date)
- updated (date)

### billing_records
- user_type (select: supplier, leader, consumer)
- user_id (relation: 動態關聯，由 user_type 決定)
- period (text, format: YYYY-MM)
- total_amount (number, min: 0)  # 總服務費金額
- status (select: unpaid, paid, overdue)
- due_date (date)
- fee_record_ids (json)  # 關聯的 platform_fees ID 列表
- created (date)
- updated (date)

### payment_records
- order_id (relation: 動態關聯，由 order_type 決定)
- order_type (select: b2b, b2c)
- user_type (select: supplier, leader, consumer)
- user_id (relation: 動態關聯，由 user_type 決定)
- amount (number, min: 0)
- payment_method (select: cash, transfer, ecpay, linepay, applepay, googlepay, credit_card, other)
- status (select: pending, paid, failed, refunded, cancelled)
- paid_at (date, nullable)
- transaction_id (text, max: 100, nullable)
- notes (text, max: 500, nullable)