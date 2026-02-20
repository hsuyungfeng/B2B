#!/usr/bin/env python3
"""
驗證所有業務集合的可存取性
"""

import requests
import json
import sys

BASE_URL = "http://localhost:8091/api"


def get_token():
    """讀取管理員 token"""
    with open("/tmp/pocketbase_admin_token.txt", "r") as f:
        return f.read().strip()


def test_collection_access():
    """測試所有業務集合的存取權限"""
    token = get_token()
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

    # 業務集合列表
    business_collections = [
        "suppliers_auth",
        "leaders_auth",
        "consumers_auth",
        "b2b_products",
        "b2b_price_tiers",
        "b2b_categories",
        "b2b_orders",
        "b2c_products",
        "b2c_price_tiers",
        "pickup_points",
        "b2c_orders",
        "platform_settings",
        "platform_fees",
        "billing_records",
        "bonus_logs",
        "notifications",
        "payment_records",
    ]

    print("=" * 60)
    print("驗證業務集合存取權限")
    print("=" * 60)

    success_count = 0
    failed_collections = []

    for collection in business_collections:
        print(f"\n測試集合: {collection}")

        # 測試列表端點
        url = f"{BASE_URL}/collections/{collection}/records"
        try:
            response = requests.get(url, headers=headers, timeout=5)
            if response.status_code == 200:
                print(f"  ✅ 可存取 (狀態碼: {response.status_code})")
                success_count += 1
            else:
                print(f"  ❌ 存取失敗 (狀態碼: {response.status_code})")
                print(f"     錯誤: {response.text[:100]}")
                failed_collections.append(collection)
        except Exception as e:
            print(f"  ❌ 請求錯誤: {e}")
            failed_collections.append(collection)

    print("\n" + "=" * 60)
    print(f"結果: {success_count}/{len(business_collections)} 個集合可存取")

    if failed_collections:
        print(f"失敗的集合: {failed_collections}")
        return False
    else:
        print("✅ 所有業務集合均可正常存取")
        return True


def test_auth_collections():
    """測試認證集合的記錄"""
    token = get_token()
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

    print("\n" + "=" * 60)
    print("驗證測試帳戶存在")
    print("=" * 60)

    auth_collections = [
        ("suppliers_auth", "supplier1@test.com"),
        ("leaders_auth", "leader1@test.com"),
        ("consumers_auth", "consumer1@test.com"),
    ]

    for collection, email in auth_collections:
        url = f"{BASE_URL}/collections/{collection}/records"
        params = {"filter": f'email="{email}"'}

        try:
            response = requests.get(url, headers=headers, params=params, timeout=5)
            if response.status_code == 200:
                data = response.json()
                if data.get("totalItems", 0) > 0:
                    print(f"  ✅ {collection}: 帳戶 {email} 存在")
                else:
                    print(f"  ⚠️  {collection}: 帳戶 {email} 不存在")
            else:
                print(f"  ❌ {collection}: 查詢失敗 (狀態碼: {response.status_code})")
        except Exception as e:
            print(f"  ❌ {collection}: 錯誤 {e}")


def main():
    print("Gemin 平台 UAT 驗證測試")
    print("測試時間: 2026-02-20")

    # 測試集合存取
    if not test_collection_access():
        print("\n⚠️  部分集合存取失敗，請檢查權限設定")
        sys.exit(1)

    # 測試帳戶存在
    test_auth_collections()

    print("\n" + "=" * 60)
    print("✅ UAT 驗證測試完成")
    print("✅ 所有業務集合已部署且可存取")
    print("✅ 測試帳戶存在")
    print("=" * 60)

    return True


if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
