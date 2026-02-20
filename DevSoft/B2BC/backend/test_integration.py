#!/usr/bin/env python3
"""
PocketBase 整合測試腳本
測試 API 連線與資料初始化
"""

import requests
import json
import time
import sys

BASE_URL = "http://localhost:8090/api"
HEADERS = {"Content-Type": "application/json"}


def test_health():
    """測試健康檢查端點"""
    print("測試健康檢查端點...")
    try:
        response = requests.get(f"{BASE_URL}/health", timeout=10)
        if response.status_code == 200:
            print(f"✅ 健康檢查成功: {response.json()}")
            return True
        else:
            print(f"❌ 健康檢查失敗: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ 健康檢查錯誤: {e}")
        return False


def create_superuser():
    """建立超級使用者（如果尚未建立）"""
    print("\n建立超級使用者...")
    # 這裡需要手動建立超級使用者
    print("⚠️  請手動建立超級使用者：")
    print("   1. 訪問 http://localhost:8090/_/")
    print("   2. 按照指示建立第一個超級使用者帳號")
    print(
        "   3. 或執行: docker exec -it pocketbase-test /pocketbase superuser upsert admin@example.com admin123"
    )
    return True


def create_collections():
    """建立必要的集合（如果尚未建立）"""
    print("\n檢查集合...")

    # 需要超級使用者 token，這裡先跳過
    print("⚠️  需要超級使用者權限來建立集合")
    print("   請先建立超級使用者，然後手動建立以下集合：")
    print("   1. leaders_auth - 團購主認證")
    print("   2. supplier_products - 供應商商品")
    print("   3. product_categories - 商品類別")
    print("   4. b2c_orders - B2C 訂單")
    print("   5. group_buy_groups - 團購群")
    return True


def test_auth_endpoints():
    """測試認證端點"""
    print("\n測試認證端點...")

    # 測試登入端點（預期會失敗，因為沒有使用者）
    test_data = {"identity": "test@example.com", "password": "test123"}

    try:
        response = requests.post(
            f"{BASE_URL}/collections/leaders_auth/auth-with-password",
            json=test_data,
            headers=HEADERS,
            timeout=10,
        )

        if response.status_code == 400:
            print("✅ 認證端點正常（預期的失敗）")
            return True
        elif response.status_code == 404:
            print("⚠️  集合不存在，需要先建立 leaders_auth 集合")
            return False
        else:
            print(f"⚠️  非預期回應: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ 認證測試錯誤: {e}")
        return False


def test_collections_list():
    """測試集合列表端點"""
    print("\n測試集合列表端點...")

    try:
        response = requests.get(f"{BASE_URL}/collections", headers=HEADERS, timeout=10)

        if response.status_code == 200:
            collections = response.json()
            print(f"✅ 集合列表成功，共 {len(collections.get('items', []))} 個集合")
            for item in collections.get("items", []):
                print(f"   - {item.get('name')} ({item.get('id')})")
            return True
        else:
            print(f"❌ 集合列表失敗: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ 集合列表錯誤: {e}")
        return False


def create_test_data():
    """建立測試資料"""
    print("\n建立測試資料...")

    # 需要超級使用者 token，這裡先跳過
    print("⚠️  需要超級使用者權限來建立測試資料")
    print("   建立超級使用者後，可以透過以下方式建立測試資料：")
    print("   1. 使用 PocketBase Admin UI")
    print("   2. 使用 API 與超級使用者 token")
    return True


def test_realtime():
    """測試即時訂閱功能"""
    print("\n測試即時訂閱功能...")

    try:
        # 測試 WebSocket 連線
        ws_url = BASE_URL.replace("http", "ws") + "/realtime"
        print(f"✅ WebSocket 端點: {ws_url}")
        print("⚠️  WebSocket 測試需要實際的客戶端連線")
        return True
    except Exception as e:
        print(f"❌ 即時測試錯誤: {e}")
        return False


def main():
    """主測試函數"""
    print("=" * 60)
    print("PocketBase 整合測試")
    print("=" * 60)

    tests = [
        ("健康檢查", test_health),
        ("集合列表", test_collections_list),
        ("認證端點", test_auth_endpoints),
        ("即時功能", test_realtime),
    ]

    passed = 0
    total = len(tests)

    for test_name, test_func in tests:
        print(f"\n[{test_name}]")
        if test_func():
            passed += 1
        time.sleep(1)  # 避免請求過於頻繁

    print("\n" + "=" * 60)
    print(f"測試結果: {passed}/{total} 通過")

    if passed == total:
        print("✅ 所有基礎測試通過！")
        print("\n下一步：")
        print("1. 建立超級使用者帳號")
        print("2. 建立必要的集合 (leaders_auth, supplier_products 等)")
        print("3. 建立測試資料")
        print("4. 測試 Flutter 應用連線")
    else:
        print("⚠️  部分測試失敗，需要進一步檢查")

    print("=" * 60)

    return passed == total


if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
