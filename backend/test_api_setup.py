#!/usr/bin/env python3
"""
PocketBase API 設定腳本
使用 API 建立必要的集合和測試資料
"""

import requests
import json
import time
import sys

BASE_URL = "http://localhost:8090/api"
HEADERS = {"Content-Type": "application/json"}


def get_admin_token():
    """取得管理員 token"""
    print("取得管理員 token...")

    # 使用預設的超級使用者登入
    login_data = {"identity": "admin@example.com", "password": "admin123"}

    try:
        response = requests.post(
            f"{BASE_URL}/admins/auth-with-password",
            json=login_data,
            headers=HEADERS,
            timeout=10,
        )

        if response.status_code == 200:
            data = response.json()
            token = data.get("token")
            print(f"✅ 管理員登入成功")
            return token
        else:
            print(f"❌ 管理員登入失敗: {response.status_code}")
            print(f"   回應: {response.text}")
            return None
    except Exception as e:
        print(f"❌ 管理員登入錯誤: {e}")
        return None


def create_collection(token, collection_data):
    """建立集合"""
    headers = HEADERS.copy()
    headers["Authorization"] = f"Bearer {token}"

    try:
        response = requests.post(
            f"{BASE_URL}/collections", json=collection_data, headers=headers, timeout=10
        )

        if response.status_code == 200:
            print(f"✅ 集合建立成功: {collection_data.get('name')}")
            return True
        else:
            print(f"❌ 集合建立失敗: {response.status_code}")
            print(f"   錯誤: {response.text}")
            return False
    except Exception as e:
        print(f"❌ 集合建立錯誤: {e}")
        return False


def create_leaders_auth_collection(token):
    """建立團購主認證集合"""
    print("\n建立 leaders_auth 集合...")

    collection = {
        "name": "leaders_auth",
        "type": "auth",
        "schema": [
            {"name": "name", "type": "text", "required": True, "max": 100},
            {"name": "phone", "type": "text", "required": True, "max": 20},
            {"name": "area", "type": "text", "required": True, "max": 100},
            {"name": "address", "type": "text", "required": True, "max": 500},
            {"name": "latitude", "type": "number"},
            {"name": "longitude", "type": "number"},
            {"name": "radius_km", "type": "number", "default": 5.0},
            {"name": "rating", "type": "number", "default": 5.0},
            {
                "name": "status",
                "type": "select",
                "options": ["pending", "active", "suspended"],
                "default": "pending",
            },
        ],
        "indexes": [
            "CREATE INDEX idx_leaders_area ON leaders_auth (area)",
            "CREATE INDEX idx_leaders_status ON leaders_auth (status)",
        ],
        "listRule": "id = @request.auth.id",
        "viewRule": "id = @request.auth.id",
        "createRule": "",
        "updateRule": "id = @request.auth.id",
        "deleteRule": "id = @request.auth.id",
    }

    return create_collection(token, collection)


def create_supplier_products_collection(token):
    """建立供應商商品集合"""
    print("\n建立 supplier_products 集合...")

    collection = {
        "name": "supplier_products",
        "type": "base",
        "schema": [
            {"name": "title", "type": "text", "required": True, "max": 200},
            {"name": "description", "type": "text", "max": 2000},
            {
                "name": "images",
                "type": "file",
                "maxSelect": 5,
                "maxSize": 5242880,
                "mimeTypes": ["image/jpeg", "image/png", "image/gif"],
            },
            {"name": "base_price", "type": "number", "required": True, "min": 0},
            {"name": "capacity", "type": "number", "required": True, "min": 1},
            {"name": "total_ordered", "type": "number", "default": 0, "min": 0},
            {
                "name": "status",
                "type": "select",
                "options": ["draft", "active", "paused", "closed"],
                "default": "draft",
            },
            {"name": "time_start", "type": "date"},
            {"name": "time_end", "type": "date"},
            {
                "name": "supplier_id",
                "type": "relation",
                "collectionId": "suppliers_auth",
                "required": True,
            },
            {
                "name": "category_id",
                "type": "relation",
                "collectionId": "product_categories",
            },
            {"name": "supplier_name", "type": "text", "max": 100},
        ],
        "indexes": [
            "CREATE INDEX idx_products_status ON supplier_products (status)",
            "CREATE INDEX idx_products_supplier ON supplier_products (supplier_id)",
            "CREATE INDEX idx_products_category ON supplier_products (category_id)",
        ],
        "listRule": "status = 'active'",
        "viewRule": "",
        "createRule": "supplier_id = @request.auth.id",
        "updateRule": "supplier_id = @request.auth.id",
        "deleteRule": "supplier_id = @request.auth.id",
    }

    return create_collection(token, collection)


def create_product_categories_collection(token):
    """建立商品類別集合"""
    print("\n建立 product_categories 集合...")

    collection = {
        "name": "product_categories",
        "type": "base",
        "schema": [
            {"name": "name", "type": "text", "required": True, "max": 100},
            {"name": "icon", "type": "text", "max": 50, "default": "category"},
            {"name": "description", "type": "text", "max": 500},
        ],
        "indexes": ["CREATE INDEX idx_categories_name ON product_categories (name)"],
        "listRule": "",
        "viewRule": "",
        "createRule": "@request.auth.id != ''",
        "updateRule": "@request.auth.id != ''",
        "deleteRule": "@request.auth.id != ''",
    }

    return create_collection(token, collection)


def create_test_leader(token):
    """建立測試團購主"""
    print("\n建立測試團購主...")

    headers = HEADERS.copy()
    headers["Authorization"] = f"Bearer {token}"

    leader_data = {
        "email": "leader1@example.com",
        "password": "leader123",
        "passwordConfirm": "leader123",
        "name": "測試團購主",
        "phone": "0912345678",
        "area": "台北市大安區",
        "address": "台北市大安區忠孝東路四段",
        "latitude": 25.0417,
        "longitude": 121.5470,
        "radius_km": 5.0,
        "rating": 5.0,
        "status": "active",
    }

    try:
        response = requests.post(
            f"{BASE_URL}/collections/leaders_auth/records",
            json=leader_data,
            headers=headers,
            timeout=10,
        )

        if response.status_code == 200:
            data = response.json()
            print(f"✅ 測試團購主建立成功: {data.get('id')}")
            return data.get("id")
        else:
            print(f"❌ 測試團購主建立失敗: {response.status_code}")
            print(f"   錯誤: {response.text}")
            return None
    except Exception as e:
        print(f"❌ 測試團購主建立錯誤: {e}")
        return None


def create_test_categories(token):
    """建立測試商品類別"""
    print("\n建立測試商品類別...")

    headers = HEADERS.copy()
    headers["Authorization"] = f"Bearer {token}"

    categories = [
        {"name": "水果", "icon": "fruits", "description": "新鮮水果"},
        {"name": "蔬菜", "icon": "vegetables", "description": "有機蔬菜"},
        {"name": "肉類", "icon": "meat", "description": "優質肉品"},
        {"name": "海鮮", "icon": "seafood", "description": "新鮮海鮮"},
        {"name": "乳製品", "icon": "dairy", "description": "乳製品"},
        {"name": "烘焙", "icon": "bakery", "description": "麵包糕點"},
    ]

    category_ids = []

    for category in categories:
        try:
            response = requests.post(
                f"{BASE_URL}/collections/product_categories/records",
                json=category,
                headers=headers,
                timeout=10,
            )

            if response.status_code == 200:
                data = response.json()
                category_ids.append(data.get("id"))
                print(f"✅ 類別建立成功: {category['name']}")
            else:
                print(f"❌ 類別建立失敗: {category['name']} - {response.status_code}")
        except Exception as e:
            print(f"❌ 類別建立錯誤: {category['name']} - {e}")

    return category_ids


def main():
    """主設定函數"""
    print("=" * 60)
    print("PocketBase API 設定")
    print("=" * 60)

    # 取得管理員 token
    token = get_admin_token()
    if not token:
        print("❌ 無法取得管理員 token，請先建立超級使用者")
        print(
            "   執行: docker exec -it pocketbase-test /pocketbase superuser upsert admin@example.com admin123"
        )
        return False

    # 建立集合
    collections = [
        ("leaders_auth", create_leaders_auth_collection),
        ("product_categories", create_product_categories_collection),
        ("supplier_products", create_supplier_products_collection),
    ]

    for name, create_func in collections:
        if not create_func(token):
            print(f"⚠️  {name} 集合建立失敗，可能已存在")

    # 建立測試資料
    print("\n" + "=" * 60)
    print("建立測試資料")
    print("=" * 60)

    # 建立測試團購主
    leader_id = create_test_leader(token)

    # 建立測試類別
    category_ids = create_test_categories(token)

    print("\n" + "=" * 60)
    print("設定完成！")
    print("=" * 60)
    print("\n測試資料:")
    if leader_id:
        print(f"✅ 團購主: leader1@example.com / leader123")
    if category_ids:
        print(f"✅ 商品類別: {len(category_ids)} 個類別已建立")

    print("\nAPI 端點:")
    print(f"✅ 健康檢查: {BASE_URL}/health")
    print(f"✅ 團購主登入: {BASE_URL}/collections/leaders_auth/auth-with-password")
    print(f"✅ 商品列表: {BASE_URL}/collections/supplier_products/records")

    return True


if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
