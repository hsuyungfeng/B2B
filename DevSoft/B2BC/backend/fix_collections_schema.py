#!/usr/bin/env python3
"""
修正業務集合 schema 格式（供 UAT 測試使用）
將現有集合更新為正確的 PocketBase v0.36.3 API 格式：
- 使用 "fields" 而非 "schema"
- select 字段使用 "values" 而非 "options"
- select 字段添加 "maxSelect": 1
"""

import requests
import json
import sys
import os

BASE_URL = "http://localhost:8091/api"


def get_token():
    """讀取管理員 token"""
    with open("/tmp/pocketbase_admin_token.txt", "r") as f:
        return f.read().strip()


def update_collection_schema(collection_name, fields):
    """更新集合的 schema"""
    token = get_token()
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

    print(f"\n更新集合 schema: {collection_name}")

    # 先獲取當前集合資訊
    get_url = f"{BASE_URL}/collections/{collection_name}"
    get_resp = requests.get(get_url, headers=headers)

    if get_resp.status_code != 200:
        print(f"❌ 無法獲取集合資訊: {get_resp.status_code}")
        print(f"   錯誤: {get_resp.text[:200]}")
        return False

    collection_data = get_resp.json()

    # 發送更新請求
    try:
        response = requests.patch(
            get_url, json={"fields": fields}, headers=headers, timeout=10
        )

        if response.status_code == 200:
            print(f"✅ 集合 schema 更新成功: {collection_name}")
            return True
        else:
            print(f"❌ 集合 schema 更新失敗: {response.status_code}")
            print(f"   錯誤: {response.text[:200]}")
            return False
    except Exception as e:
        print(f"❌ 集合 schema 更新錯誤: {e}")
        return False


def get_payment_records_fields():
    """支付記錄集合 fields"""
    return [
        {"name": "order_id", "type": "text", "required": True, "max": 100},
        {
            "name": "order_type",
            "type": "select",
            "values": ["b2b", "b2c"],
            "maxSelect": 1,
            "required": True,
        },
        {
            "name": "user_type",
            "type": "select",
            "values": ["supplier", "leader", "consumer"],
            "maxSelect": 1,
            "required": True,
        },
        {"name": "user_id", "type": "text", "required": True, "max": 100},
        {"name": "amount", "type": "number", "required": True, "min": 0},
        {
            "name": "payment_method",
            "type": "select",
            "values": ["cash", "transfer", "ecpay", "other"],
            "maxSelect": 1,
            "required": True,
        },
        {
            "name": "status",
            "type": "select",
            "values": ["pending", "paid", "failed", "refunded"],
            "maxSelect": 1,
            "required": True,
            "default": "pending",
        },
        {"name": "paid_at", "type": "date", "required": False},
        {"name": "transaction_id", "type": "text", "required": False, "max": 100},
        {"name": "notes", "type": "text", "required": False, "max": 500},
    ]


def get_b2b_products_fields():
    """B2B 商品集合 fields"""
    return [
        {"name": "supplier_id", "type": "text", "required": True, "max": 100},
        {"name": "title", "type": "text", "required": True, "max": 255},
        {"name": "description", "type": "text", "required": False, "max": 2000},
        {"name": "base_price", "type": "number", "required": True, "min": 0},
        {"name": "capacity", "type": "number", "required": True, "min": 1},
        {
            "name": "total_ordered",
            "type": "number",
            "required": True,
            "min": 0,
            "default": 0,
        },
        {
            "name": "status",
            "type": "select",
            "values": ["draft", "active", "closed", "paused"],
            "maxSelect": 1,
            "required": True,
            "default": "draft",
        },
        {"name": "time_start", "type": "date", "required": True},
        {"name": "time_end", "type": "date", "required": True},
        {"name": "category_id", "type": "text", "required": False, "max": 100},
    ]


def get_b2b_orders_fields():
    """B2B 訂單集合 fields"""
    return [
        {"name": "supplier_id", "type": "text", "required": True, "max": 100},
        {"name": "leader_id", "type": "text", "required": True, "max": 100},
        {"name": "product_id", "type": "text", "required": True, "max": 100},
        {"name": "quantity", "type": "number", "required": True, "min": 1},
        {"name": "unit_price", "type": "number", "required": True, "min": 0},
        {"name": "total_amount", "type": "number", "required": True, "min": 0},
        {
            "name": "status",
            "type": "select",
            "values": ["pending", "confirmed", "shipped", "delivered", "cancelled"],
            "maxSelect": 1,
            "required": True,
            "default": "pending",
        },
        {"name": "order_date", "type": "date", "required": True},
        {"name": "expected_delivery", "type": "date", "required": False},
        {"name": "actual_delivery", "type": "date", "required": False},
    ]


def get_b2c_products_fields():
    """B2C 商品集合 fields"""
    return [
        {"name": "leader_id", "type": "text", "required": True, "max": 100},
        {"name": "b2b_product_id", "type": "text", "required": True, "max": 100},
        {"name": "title", "type": "text", "required": True, "max": 255},
        {"name": "description", "type": "text", "required": False, "max": 2000},
        {"name": "price", "type": "number", "required": True, "min": 0},
        {"name": "stock", "type": "number", "required": True, "min": 0},
        {
            "name": "status",
            "type": "select",
            "values": ["draft", "active", "sold_out", "closed"],
            "maxSelect": 1,
            "required": True,
            "default": "draft",
        },
        {"name": "location_lat", "type": "number", "required": False},
        {"name": "location_lng", "type": "number", "required": False},
        {"name": "pickup_address", "type": "text", "required": False, "max": 500},
        {"name": "pickup_hours", "type": "text", "required": False, "max": 200},
    ]


def get_b2c_orders_fields():
    """B2C 訂單集合 fields"""
    return [
        {"name": "consumer_id", "type": "text", "required": True, "max": 100},
        {"name": "product_id", "type": "text", "required": True, "max": 100},
        {"name": "leader_id", "type": "text", "required": True, "max": 100},
        {"name": "quantity", "type": "number", "required": True, "min": 1},
        {"name": "unit_price", "type": "number", "required": True, "min": 0},
        {"name": "total_amount", "type": "number", "required": True, "min": 0},
        {
            "name": "status",
            "type": "select",
            "values": [
                "pending",
                "confirmed",
                "ready_for_pickup",
                "picked_up",
                "cancelled",
            ],
            "maxSelect": 1,
            "required": True,
            "default": "pending",
        },
        {"name": "order_date", "type": "date", "required": True},
        {"name": "pickup_date", "type": "date", "required": False},
        {
            "name": "payment_status",
            "type": "select",
            "values": ["unpaid", "paid", "refunded"],
            "maxSelect": 1,
            "required": True,
            "default": "unpaid",
        },
    ]


def get_platform_fees_fields():
    """平台服務費集合 fields"""
    return [
        {
            "name": "user_type",
            "type": "select",
            "values": ["supplier", "leader", "consumer"],
            "maxSelect": 1,
            "required": True,
        },
        {"name": "user_id", "type": "text", "required": True, "max": 100},
        {
            "name": "period",
            "type": "text",
            "required": True,
            "max": 7,
            "pattern": "^\\d{4}-\\d{2}$",
        },
        {"name": "total_amount", "type": "number", "required": True, "min": 0},
        {"name": "fee_amount", "type": "number", "required": True, "min": 0},
        {"name": "fee_rate", "type": "number", "required": True, "min": 0},
        {
            "name": "status",
            "type": "select",
            "values": ["unpaid", "billed", "paid"],
            "maxSelect": 1,
            "required": True,
            "default": "unpaid",
        },
        {"name": "related_orders", "type": "json", "required": False},
        {"name": "billing_id", "type": "text", "required": False, "max": 100},
    ]


def get_bonus_logs_fields():
    """購物金記錄集合 fields"""
    return [
        {
            "name": "user_type",
            "type": "select",
            "values": ["supplier", "leader", "consumer"],
            "maxSelect": 1,
            "required": True,
        },
        {"name": "user_id", "type": "text", "required": True, "max": 100},
        {"name": "amount", "type": "number", "required": True},
        {"name": "balance_after", "type": "number", "required": True},
        {
            "name": "type",
            "type": "select",
            "values": ["deposit", "withdraw", "refund", "reward", "penalty"],
            "maxSelect": 1,
            "required": True,
        },
        {"name": "related_order_id", "type": "text", "required": False, "max": 100},
        {"name": "notes", "type": "text", "required": False, "max": 500},
    ]


def main():
    print("=" * 60)
    print("修正業務集合 schema 格式（PocketBase v0.36.3 API 相容）")
    print("=" * 60)

    collections = [
        ("payment_records", get_payment_records_fields),
        ("b2b_products", get_b2b_products_fields),
        ("b2b_orders", get_b2b_orders_fields),
        ("b2c_products", get_b2c_products_fields),
        ("b2c_orders", get_b2c_orders_fields),
        ("platform_fees", get_platform_fees_fields),
        ("bonus_logs", get_bonus_logs_fields),
    ]

    success_count = 0
    for name, get_fields_func in collections:
        fields = get_fields_func()
        if update_collection_schema(name, fields):
            success_count += 1

    print("\n" + "=" * 60)
    print(f"結果: {success_count}/{len(collections)} 個集合 schema 更新成功")
    print("=" * 60)

    return success_count == len(collections)


if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
