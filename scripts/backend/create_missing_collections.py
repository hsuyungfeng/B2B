#!/usr/bin/env python3
"""
創建缺失的業務集合 - 用於完成安全審計高優先級項目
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


def create_b2b_price_tiers():
    """創建 B2B 階梯定價集合"""
    collection = {
        "name": "b2b_price_tiers",
        "type": "base",
        "fields": [
            {"name": "product_id", "type": "text", "required": True, "max": 100},
            {"name": "min_quantity", "type": "number", "required": True, "min": 1},
            {"name": "price", "type": "number", "required": True, "min": 0},
        ],
        "listRule": None,
        "viewRule": None,
        "createRule": None,
        "updateRule": None,
        "deleteRule": None,
    }
    return create_collection(collection)


def create_b2b_categories():
    """創建 B2B 分類集合"""
    collection = {
        "name": "b2b_categories",
        "type": "base",
        "fields": [
            {"name": "name", "type": "text", "required": True, "max": 100},
            {"name": "parent_id", "type": "text", "required": False, "max": 100},
            {"name": "level", "type": "number", "required": True, "min": 1, "max": 3},
        ],
        "listRule": None,
        "viewRule": None,
        "createRule": None,
        "updateRule": None,
        "deleteRule": None,
    }
    return create_collection(collection)


def create_b2c_price_tiers():
    """創建 B2C 階梯定價集合"""
    collection = {
        "name": "b2c_price_tiers",
        "type": "base",
        "fields": [
            {"name": "product_id", "type": "text", "required": True, "max": 100},
            {"name": "min_quantity", "type": "number", "required": True, "min": 1},
            {"name": "price", "type": "number", "required": True, "min": 0},
        ],
        "listRule": None,
        "viewRule": None,
        "createRule": None,
        "updateRule": None,
        "deleteRule": None,
    }
    return create_collection(collection)


def create_pickup_points():
    """創建取貨點集合"""
    collection = {
        "name": "pickup_points",
        "type": "base",
        "fields": [
            {"name": "leader_id", "type": "text", "required": True, "max": 100},
            {"name": "name", "type": "text", "required": True, "max": 100},
            {"name": "address", "type": "text", "required": True, "max": 500},
            {"name": "location_lat", "type": "number", "required": True},
            {"name": "location_lng", "type": "number", "required": True},
            {"name": "contact_phone", "type": "text", "required": False, "max": 20},
            {"name": "operating_hours", "type": "text", "required": False, "max": 200},
            {
                "name": "status",
                "type": "select",
                "values": ["active", "inactive", "closed"],
                "maxSelect": 1,
                "required": True,
                "default": "active",
            },
        ],
        "listRule": None,
        "viewRule": None,
        "createRule": None,
        "updateRule": None,
        "deleteRule": None,
    }
    return create_collection(collection)


def create_platform_settings():
    """創建平台設定集合"""
    collection = {
        "name": "platform_settings",
        "type": "base",
        "fields": [
            {
                "name": "supplier_fee_rate",
                "type": "number",
                "required": True,
                "min": 0,
                "max": 1,
            },
            {
                "name": "leader_fee_rate",
                "type": "number",
                "required": True,
                "min": 0,
                "max": 1,
            },
            {
                "name": "consumer_search_radius_km",
                "type": "number",
                "required": True,
                "min": 1,
                "max": 50,
            },
            {"name": "platform_name", "type": "text", "required": True, "max": 100},
            {
                "name": "currency",
                "type": "text",
                "required": True,
                "max": 3,
                "default": "TWD",
            },
            {
                "name": "timezone",
                "type": "text",
                "required": True,
                "max": 50,
                "default": "Asia/Taipei",
            },
        ],
        "listRule": None,
        "viewRule": None,
        "createRule": None,
        "updateRule": None,
        "deleteRule": None,
    }
    return create_collection(collection)


def create_billing_records():
    """創建帳單記錄集合"""
    collection = {
        "name": "billing_records",
        "type": "base",
        "fields": [
            {
                "name": "user_type",
                "type": "select",
                "values": ["supplier", "leader", "consumer"],
                "maxSelect": 1,
                "required": True,
            },
            {"name": "user_id", "type": "text", "required": True, "max": 100},
            {"name": "period", "type": "text", "required": True, "max": 7},
            {"name": "total_amount", "type": "number", "required": True, "min": 0},
            {"name": "fee_amount", "type": "number", "required": True, "min": 0},
            {"name": "net_amount", "type": "number", "required": True},
            {
                "name": "status",
                "type": "select",
                "values": ["draft", "issued", "paid", "overdue"],
                "maxSelect": 1,
                "required": True,
                "default": "draft",
            },
            {"name": "due_date", "type": "date", "required": True},
            {"name": "paid_date", "type": "date", "required": False},
            {"name": "invoice_number", "type": "text", "required": False, "max": 50},
        ],
        "listRule": None,
        "viewRule": None,
        "createRule": None,
        "updateRule": None,
        "deleteRule": None,
    }
    return create_collection(collection)


def create_notifications():
    """創建通知集合"""
    collection = {
        "name": "notifications",
        "type": "base",
        "fields": [
            {
                "name": "user_type",
                "type": "select",
                "values": ["supplier", "leader", "consumer"],
                "maxSelect": 1,
                "required": True,
            },
            {"name": "user_id", "type": "text", "required": True, "max": 100},
            {"name": "title", "type": "text", "required": True, "max": 200},
            {"name": "content", "type": "text", "required": True, "max": 1000},
            {
                "name": "type",
                "type": "select",
                "values": ["system", "order", "payment", "alert", "promotion"],
                "maxSelect": 1,
                "required": True,
            },
            {
                "name": "status",
                "type": "select",
                "values": ["unread", "read", "archived"],
                "maxSelect": 1,
                "required": True,
                "default": "unread",
            },
            {
                "name": "related_record_id",
                "type": "text",
                "required": False,
                "max": 100,
            },
            {"name": "sent_at", "type": "date", "required": True},
            {"name": "read_at", "type": "date", "required": False},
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
    print("創建缺失的業務集合 - 安全審計高優先級項目")
    print("=" * 60)

    collections = [
        ("b2b_price_tiers", create_b2b_price_tiers),
        ("b2b_categories", create_b2b_categories),
        ("b2c_price_tiers", create_b2c_price_tiers),
        ("pickup_points", create_pickup_points),
        ("platform_settings", create_platform_settings),
        ("billing_records", create_billing_records),
        ("notifications", create_notifications),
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
