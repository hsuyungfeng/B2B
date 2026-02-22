#!/usr/bin/env python3
"""
創建金流相關集合
"""

import requests
import json
import sys

BASE_URL = "http://localhost:8090/api"
TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTc3MTYwNDQ4NCwiaWQiOiJwZmxzamF2cW12dmFpaDMiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.9ONJ2D3jCg4dL5lz1IAemlHYMOMjqCK2Y7FSNFrWWUw"
HEADERS = {"Content-Type": "application/json", "Authorization": f"Bearer {TOKEN}"}


def create_collection(collection_data):
    """創建集合"""
    try:
        response = requests.post(
            f"{BASE_URL}/collections", json=collection_data, headers=HEADERS, timeout=10
        )

        if response.status_code == 200:
            print(f"✅ 集合創建成功: {collection_data.get('name')}")
            return True
        else:
            print(f"❌ 集合創建失敗: {response.status_code}")
            print(f"   錯誤: {response.text[:200]}")
            # 如果集合已存在，嘗試更新
            if (
                response.status_code == 400
                and "already exists" in response.text.lower()
            ):
                print(f"⚠️  集合已存在，嘗試更新...")
                # 獲取現有集合ID
                list_resp = requests.get(f"{BASE_URL}/collections", headers=HEADERS)
                if list_resp.status_code == 200:
                    collections = list_resp.json().get("items", [])
                    for col in collections:
                        if col.get("name") == collection_data.get("name"):
                            update_url = f"{BASE_URL}/collections/{col.get('id')}"
                            update_resp = requests.patch(
                                update_url, json=collection_data, headers=HEADERS
                            )
                            if update_resp.status_code == 200:
                                print(f"✅ 集合更新成功: {collection_data.get('name')}")
                                return True
                            else:
                                print(f"❌ 集合更新失敗: {update_resp.status_code}")
                return False
            return False
    except Exception as e:
        print(f"❌ 集合創建錯誤: {e}")
        return False


def create_payment_records():
    """創建支付記錄集合"""
    print("\n創建 payment_records 集合...")

    collection = {
        "name": "payment_records",
        "type": "base",
        "schema": [
            {"name": "order_id", "type": "text", "required": False, "max": 100},
            {
                "name": "order_type",
                "type": "select",
                "options": ["b2b", "b2c"],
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
                "name": "payment_method",
                "type": "select",
                "options": [
                    "cash",
                    "transfer",
                    "ecpay",
                    "linepay",
                    "applepay",
                    "googlepay",
                    "credit_card",
                    "other",
                ],
                "required": True,
            },
            {
                "name": "status",
                "type": "select",
                "options": ["pending", "paid", "failed", "refunded", "cancelled"],
                "required": True,
                "default": "pending",
            },
            {"name": "paid_at", "type": "date", "required": False},
            {"name": "transaction_id", "type": "text", "required": False, "max": 100},
            {"name": "notes", "type": "text", "required": False, "max": 500},
        ],
        "indexes": [
            "CREATE INDEX idx_payment_user ON payment_records (user_type, user_id)",
            "CREATE INDEX idx_payment_status ON payment_records (status)",
            "CREATE INDEX idx_payment_order ON payment_records (order_type, order_id)",
        ],
        "listRule": "user_id = @request.auth.id && user_type = @request.auth.collectionName",
        "viewRule": "user_id = @request.auth.id && user_type = @request.auth.collectionName",
        "createRule": "@request.auth.id != ''",
        "updateRule": "user_id = @request.auth.id && user_type = @request.auth.collectionName",
        "deleteRule": "user_id = @request.auth.id && user_type = @request.auth.collectionName",
    }

    return create_collection(collection)


def create_platform_fees():
    """創建平台服務費集合"""
    print("\n創建 platform_fees 集合...")

    collection = {
        "name": "platform_fees",
        "type": "base",
        "schema": [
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
            {"name": "created", "type": "date", "required": False},
            {"name": "updated", "type": "date", "required": False},
        ],
        "indexes": [
            "CREATE INDEX idx_fees_user ON platform_fees (user_type, user_id)",
            "CREATE INDEX idx_fees_period ON platform_fees (period)",
            "CREATE INDEX idx_fees_status ON platform_fees (status)",
        ],
        "listRule": "user_id = @request.auth.id && user_type = @request.auth.collectionName",
        "viewRule": "user_id = @request.auth.id && user_type = @request.auth.collectionName",
        "createRule": "@request.auth.id != ''",
        "updateRule": "user_id = @request.auth.id && user_type = @request.auth.collectionName",
        "deleteRule": "user_id = @request.auth.id && user_type = @request.auth.collectionName",
    }

    return create_collection(collection)


def create_billing_records():
    """創建帳單記錄集合"""
    print("\n創建 billing_records 集合...")

    collection = {
        "name": "billing_records",
        "type": "base",
        "schema": [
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
            {
                "name": "status",
                "type": "select",
                "options": ["unpaid", "paid", "overdue"],
                "required": True,
                "default": "unpaid",
            },
            {"name": "due_date", "type": "date", "required": True},
            {"name": "fee_record_ids", "type": "json", "required": False},
            {"name": "created", "type": "date", "required": False},
            {"name": "updated", "type": "date", "required": False},
        ],
        "indexes": [
            "CREATE INDEX idx_billing_user ON billing_records (user_type, user_id)",
            "CREATE INDEX idx_billing_period ON billing_records (period)",
            "CREATE INDEX idx_billing_status ON billing_records (status)",
        ],
        "listRule": "user_id = @request.auth.id && user_type = @request.auth.collectionName",
        "viewRule": "user_id = @request.auth.id && user_type = @request.auth.collectionName",
        "createRule": "@request.auth.id != ''",
        "updateRule": "user_id = @request.auth.id && user_type = @request.auth.collectionName",
        "deleteRule": "user_id = @request.auth.id && user_type = @request.auth.collectionName",
    }

    return create_collection(collection)


def create_bonus_logs():
    """創建購物金記錄集合"""
    print("\n創建 bonus_logs 集合...")

    collection = {
        "name": "bonus_logs",
        "type": "base",
        "schema": [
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
            {"name": "created", "type": "date", "required": False},
        ],
        "indexes": [
            "CREATE INDEX idx_bonus_user ON bonus_logs (user_type, user_id)",
            "CREATE INDEX idx_bonus_type ON bonus_logs (type)",
            "CREATE INDEX idx_bonus_created ON bonus_logs (created)",
        ],
        "listRule": "user_id = @request.auth.id && user_type = @request.auth.collectionName",
        "viewRule": "user_id = @request.auth.id && user_type = @request.auth.collectionName",
        "createRule": "@request.auth.id != ''",
        "updateRule": "user_id = @request.auth.id && user_type = @request.auth.collectionName",
        "deleteRule": "user_id = @request.auth.id && user_type = @request.auth.collectionName",
    }

    return create_collection(collection)


def main():
    print("=" * 60)
    print("創建金流相關集合")
    print("=" * 60)

    collections = [
        ("payment_records", create_payment_records),
        ("platform_fees", create_platform_fees),
        ("billing_records", create_billing_records),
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
