#!/usr/bin/env python3
"""
創建最小化業務集合（供 UAT 測試使用） - 測試環境版本
簡化 schema，無複雜規則與索引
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


def create_collection(collection_data):
    """創建集合"""
    token = get_token()
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

    print(f"\n創建集合: {collection_data.get('name')}")

    # 檢查集合是否已存在
    list_url = f"{BASE_URL}/collections"
    list_resp = requests.get(list_url, headers=headers)
    if list_resp.status_code == 200:
        collections = list_resp.json().get("items", [])
        for col in collections:
            if col.get("name") == collection_data.get("name"):
                print(f"⚠️  集合已存在，跳過...")
                return True

    # 創建集合
    try:
        response = requests.post(
            list_url, json=collection_data, headers=headers, timeout=10
        )

        if response.status_code == 200:
            print(f"✅ 集合創建成功: {collection_data.get('name')}")
            return True
        else:
            print(f"❌ 集合創建失敗: {response.status_code}")
            print(f"   錯誤: {response.text[:200]}")
            return False
    except Exception as e:
        print(f"❌ 集合創建錯誤: {e}")
        return False


def create_payment_records():
    """創建支付記錄集合（簡化版）"""
    collection = {
        "name": "payment_records",
        "type": "base",
        "fields": [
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
                "options": ["supplier", "leader", "consumer"],
                "required": True,
            },
            {"name": "user_id", "type": "text", "required": True, "max": 100},
            {"name": "amount", "type": "number", "required": True, "min": 0},
            {
                "name": "user_type",
                "type": "select",
                "values": ["supplier", "leader", "consumer"],
                "maxSelect": 1,
                "required": True,
            },
            {
                "name": "status",
                "type": "select",
                "options": ["pending", "paid", "failed", "refunded"],
                "required": True,
                "default": "pending",
            },
            {"name": "paid_at", "type": "date", "required": False},
            {"name": "transaction_id", "type": "text", "required": False, "max": 100},
            {"name": "notes", "type": "text", "required": False, "max": 500},
        ],
        "listRule": None,
        "viewRule": None,
        "createRule": None,
        "updateRule": None,
        "deleteRule": None,
    }
    return create_collection(collection)


def create_b2b_products():
    """創建 B2B 商品集合（簡化版）"""
    collection = {
        "name": "b2b_products",
        "type": "base",
        "fields": [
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
                "options": ["draft", "active", "closed", "paused"],
                "required": True,
                "default": "draft",
            },
            {"name": "time_start", "type": "date", "required": True},
            {"name": "time_end", "type": "date", "required": True},
            {"name": "category_id", "type": "text", "required": False, "max": 100},
        ],
        "listRule": None,
        "viewRule": None,
        "createRule": None,
        "updateRule": None,
        "deleteRule": None,
    }
    return create_collection(collection)


def create_b2b_orders():
    """創建 B2B 訂單集合（簡化版）"""
    collection = {
        "name": "b2b_orders",
        "type": "base",
        "fields": [
            {"name": "supplier_id", "type": "text", "required": True, "max": 100},
            {"name": "leader_id", "type": "text", "required": True, "max": 100},
            {"name": "product_id", "type": "text", "required": True, "max": 100},
            {"name": "quantity", "type": "number", "required": True, "min": 1},
            {"name": "unit_price", "type": "number", "required": True, "min": 0},
            {"name": "total_amount", "type": "number", "required": True, "min": 0},
            {
                "name": "status",
                "type": "select",
                "options": [
                    "pending",
                    "confirmed",
                    "shipped",
                    "delivered",
                    "cancelled",
                ],
                "required": True,
                "default": "pending",
            },
            {"name": "order_date", "type": "date", "required": True},
            {"name": "expected_delivery", "type": "date", "required": False},
            {"name": "actual_delivery", "type": "date", "required": False},
        ],
        "listRule": None,
        "viewRule": None,
        "createRule": None,
        "updateRule": None,
        "deleteRule": None,
    }
    return create_collection(collection)


def create_b2c_products():
    """創建 B2C 商品集合（簡化版）"""
    collection = {
        "name": "b2c_products",
        "type": "base",
        "fields": [
            {"name": "leader_id", "type": "text", "required": True, "max": 100},
            {"name": "b2b_product_id", "type": "text", "required": True, "max": 100},
            {"name": "title", "type": "text", "required": True, "max": 255},
            {"name": "description", "type": "text", "required": False, "max": 2000},
            {"name": "price", "type": "number", "required": True, "min": 0},
            {"name": "stock", "type": "number", "required": True, "min": 0},
            {
                "name": "status",
                "type": "select",
                "options": ["draft", "active", "sold_out", "closed"],
                "required": True,
                "default": "draft",
            },
            {"name": "location_lat", "type": "number", "required": False},
            {"name": "location_lng", "type": "number", "required": False},
            {"name": "pickup_address", "type": "text", "required": False, "max": 500},
            {"name": "pickup_hours", "type": "text", "required": False, "max": 200},
        ],
        "listRule": None,
        "viewRule": None,
        "createRule": None,
        "updateRule": None,
        "deleteRule": None,
    }
    return create_collection(collection)


def create_b2c_orders():
    """創建 B2C 訂單集合（簡化版）"""
    collection = {
        "name": "b2c_orders",
        "type": "base",
        "fields": [
            {"name": "consumer_id", "type": "text", "required": True, "max": 100},
            {"name": "product_id", "type": "text", "required": True, "max": 100},
            {"name": "leader_id", "type": "text", "required": True, "max": 100},
            {"name": "quantity", "type": "number", "required": True, "min": 1},
            {"name": "unit_price", "type": "number", "required": True, "min": 0},
            {"name": "total_amount", "type": "number", "required": True, "min": 0},
            {
                "name": "status",
                "type": "select",
                "options": [
                    "pending",
                    "confirmed",
                    "ready_for_pickup",
                    "picked_up",
                    "cancelled",
                ],
                "required": True,
                "default": "pending",
            },
            {"name": "order_date", "type": "date", "required": True},
            {"name": "pickup_date", "type": "date", "required": False},
            {
                "name": "payment_status",
                "type": "select",
                "options": ["unpaid", "paid", "refunded"],
                "required": True,
                "default": "unpaid",
            },
        ],
        "listRule": None,
        "viewRule": None,
        "createRule": None,
        "updateRule": None,
        "deleteRule": None,
    }
    return create_collection(collection)


def create_platform_fees():
    """創建平台服務費集合（簡化版）"""
    collection = {
        "name": "platform_fees",
        "type": "base",
        "fields": [
            {
                "name": "user_type",
                "type": "select",
                "options": ["supplier", "leader", "consumer"],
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
                "options": ["unpaid", "billed", "paid"],
                "required": True,
                "default": "unpaid",
            },
            {"name": "related_orders", "type": "json", "required": False},
            {"name": "billing_id", "type": "text", "required": False, "max": 100},
        ],
        "listRule": None,
        "viewRule": None,
        "createRule": None,
        "updateRule": None,
        "deleteRule": None,
    }
    return create_collection(collection)


def create_bonus_logs():
    """創建購物金記錄集合（簡化版）"""
    collection = {
        "name": "bonus_logs",
        "type": "base",
        "fields": [
            {
                "name": "user_type",
                "type": "select",
                "options": ["supplier", "leader", "consumer"],
                "required": True,
            },
            {"name": "user_id", "type": "text", "required": True, "max": 100},
            {"name": "amount", "type": "number", "required": True},
            {"name": "balance_after", "type": "number", "required": True},
            {
                "name": "type",
                "type": "select",
                "options": ["deposit", "withdraw", "refund", "reward", "penalty"],
                "required": True,
            },
            {"name": "related_order_id", "type": "text", "required": False, "max": 100},
            {"name": "notes", "type": "text", "required": False, "max": 500},
        ],
        "listRule": None,
        "viewRule": None,
        "createRule": None,
        "updateRule": None,
        "deleteRule": None,
    }
    return create_collection(collection)


def main():
    print("=" * 60)
    print("創建最小化業務集合（供 UAT 測試使用）")
    print("=" * 60)

    collections = [
        ("payment_records", create_payment_records),
        ("b2b_products", create_b2b_products),
        ("b2b_orders", create_b2b_orders),
        ("b2c_products", create_b2c_products),
        ("b2c_orders", create_b2c_orders),
        ("platform_fees", create_platform_fees),
        ("bonus_logs", create_bonus_logs),
    ]

    success_count = 0
    for name, create_func in collections:
        if create_func():
            success_count += 1

    print("\n" + "=" * 60)
    print(f"結果: {success_count}/{len(collections)} 個集合創建成功")
    print("=" * 60)

    return success_count == len(collections)


if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
