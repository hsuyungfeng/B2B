#!/usr/bin/env python3
"""
創建基本的認證 collections (測試環境版本)
"""

import requests
import json
import sys

BASE_URL = "http://localhost:8091/api"


def get_token():
    """讀取 token 文件"""
    with open("/tmp/pocketbase_admin_token.txt", "r") as f:
        return f.read().strip()


def create_auth_collection(name, collection_name, fields):
    """創建認證 collection"""

    token = get_token()
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

    collection_data = {
        "name": name,
        "type": "auth",
        "schema": fields,
        "listRule": f"id = @request.auth.id",
        "viewRule": f"id = @request.auth.id",
        "createRule": "",
        "updateRule": f"id = @request.auth.id",
        "deleteRule": None,
        "options": {
            "allowEmailAuth": True,
            "allowOAuth2Auth": False,
            "allowUsernameAuth": False,
            "exceptEmailDomains": None,
            "manageRule": None,
            "minPasswordLength": 8,
            "onlyEmailDomains": None,
            "requireEmail": True,
        },
    }

    print(f"\n創建 {name} collection...")

    try:
        response = requests.post(
            f"{BASE_URL}/collections", json=collection_data, headers=headers, timeout=10
        )

        if response.status_code == 200:
            print(f"✅ {name} 創建成功")
            return True
        elif response.status_code == 400 and "already exists" in response.text.lower():
            print(f"⚠️  {name} 已存在")
            return True
        else:
            print(f"❌ {name} 創建失敗: {response.status_code}")
            print(f"   錯誤: {response.text[:200]}")
            return False
    except Exception as e:
        print(f"❌ {name} 創建錯誤: {e}")
        return False


def main():
    """創建三個認證 collections"""

    # 基本字段
    base_fields = [
        {"name": "name", "type": "text", "required": True, "max": 255},
        {
            "name": "avatar",
            "type": "file",
            "required": False,
            "maxSelect": 1,
            "maxSize": 5242880,
            "mimeTypes": ["image/jpeg", "image/png", "image/gif"],
        },
    ]

    # 供應商特定字段
    supplier_fields = base_fields + [
        {"name": "company_name", "type": "text", "required": True, "max": 255},
        {"name": "tax_id", "type": "text", "required": True, "max": 50},
        {"name": "address", "type": "text", "required": True, "max": 500},
        {"name": "contact_person", "type": "text", "required": True, "max": 100},
        {"name": "phone", "type": "text", "required": True, "max": 20},
    ]

    # 團購主特定字段
    leader_fields = base_fields + [
        {"name": "region", "type": "text", "required": True, "max": 100},
        {"name": "radius_km", "type": "number", "required": True, "min": 1, "max": 50},
        {"name": "shop_address", "type": "text", "required": True, "max": 500},
        {"name": "shop_phone", "type": "text", "required": True, "max": 20},
        {"name": "business_hours", "type": "text", "required": False, "max": 500},
    ]

    # 消費者特定字段
    consumer_fields = base_fields + [
        {"name": "phone", "type": "text", "required": True, "max": 20},
        {"name": "address", "type": "text", "required": True, "max": 500},
        {
            "name": "preferred_pickup_point",
            "type": "text",
            "required": False,
            "max": 100,
        },
        {"name": "notification_preferences", "type": "json", "required": False},
    ]

    print("開始創建認證 collections...")

    success = True
    success &= create_auth_collection("suppliers_auth", "供應商", supplier_fields)
    success &= create_auth_collection("leaders_auth", "團購主", leader_fields)
    success &= create_auth_collection("consumers_auth", "消費者", consumer_fields)

    if success:
        print("\n✅ 所有認證 collections 創建成功!")
        return 0
    else:
        print("\n❌ 部分 collections 創建失敗")
        return 1


if __name__ == "__main__":
    sys.exit(main())
