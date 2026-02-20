#!/usr/bin/env python3
"""
創建測試帳號（供應商、團購主、消費者） - 測試環境版本
"""

import requests
import json
import sys

BASE_URL = "http://localhost:8091/api"


def get_token():
    """讀取管理員 token"""
    with open("/tmp/pocketbase_admin_token.txt", "r") as f:
        return f.read().strip()


def create_user(collection_name, user_data):
    """在 auth collection 中創建使用者"""

    token = get_token()
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

    print(f"\n創建 {collection_name} 使用者: {user_data.get('email')}")

    # 對於 auth collections，使用 records 端點創建使用者
    url = f"{BASE_URL}/collections/{collection_name}/records"

    try:
        response = requests.post(url, json=user_data, headers=headers, timeout=10)

        if response.status_code == 200:
            print(f"✅ {collection_name} 使用者創建成功")
            result = response.json()
            user_id = result.get("id")
            print(f"   使用者 ID: {user_id}")
            return user_id
        else:
            print(f"❌ {collection_name} 使用者創建失敗: {response.status_code}")
            print(f"   錯誤: {response.text[:200]}")
            return None
    except Exception as e:
        print(f"❌ {collection_name} 使用者創建錯誤: {e}")
        return None


def main():
    """創建測試帳號"""

    print("開始創建測試帳號...")

    # 供應商帳號
    supplier_data = {
        "email": "supplier1@test.com",
        "password": "test1234",
        "passwordConfirm": "test1234",
        "name": "測試供應商",
        "company_name": "測試供應商有限公司",
        "tax_id": "12345678",
        "address": "台北市大安區測試地址123號",
        "contact_person": "王測試",
        "phone": "02-12345678",
        "avatar": None,
    }

    # 團購主帳號
    leader_data = {
        "email": "leader1@test.com",
        "password": "test1234",
        "passwordConfirm": "test1234",
        "name": "測試團購主",
        "region": "台北市大安區",
        "radius_km": 5,
        "shop_address": "台北市大安區團購店456號",
        "shop_phone": "02-87654321",
        "business_hours": "09:00-18:00",
        "avatar": None,
    }

    # 消費者帳號
    consumer_data = {
        "email": "consumer1@test.com",
        "password": "test1234",
        "passwordConfirm": "test1234",
        "name": "測試消費者",
        "phone": "0912345678",
        "address": "台北市大安區消費者地址789號",
        "preferred_pickup_point": "大安店",
        "notification_preferences": {"email": True, "sms": True},
        "avatar": None,
    }

    success = True
    supplier_id = create_user("suppliers_auth", supplier_data)
    leader_id = create_user("leaders_auth", leader_data)
    consumer_id = create_user("consumers_auth", consumer_data)

    if supplier_id and leader_id and consumer_id:
        print("\n✅ 所有測試帳號創建成功!")

        # 保存帳號資訊供測試使用
        accounts = {
            "supplier": {
                "email": "supplier1@test.com",
                "password": "test1234",
                "id": supplier_id,
            },
            "leader": {
                "email": "leader1@test.com",
                "password": "test1234",
                "id": leader_id,
            },
            "consumer": {
                "email": "consumer1@test.com",
                "password": "test1234",
                "id": consumer_id,
            },
        }

        with open("/tmp/test_accounts.json", "w") as f:
            json.dump(accounts, f, indent=2)

        print("帳號資訊已保存到 /tmp/test_accounts.json")
        return 0
    else:
        print("\n❌ 部分測試帳號創建失敗")
        return 1


if __name__ == "__main__":
    sys.exit(main())
