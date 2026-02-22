#!/usr/bin/env python3
"""
Phase 9 UAT 端到端集成測試腳本
測試供應商、團購主、消費者完整流程
"""

import requests
import json
import sys
import time

BASE_URL = "http://localhost:8091/api"


def load_test_accounts():
    """載入測試帳戶資訊"""
    with open("/tmp/test_accounts.json", "r") as f:
        return json.load(f)


def authenticate_user(email, password, collection):
    """使用者認證並取得 token"""
    url = f"{BASE_URL}/collections/{collection}/auth-with-password"
    data = {"identity": email, "password": password}

    try:
        response = requests.post(url, json=data, timeout=10)
        if response.status_code == 200:
            result = response.json()
            return result.get("token"), result.get("record", {}).get("id")
        else:
            print(
                f"❌ 認證失敗 {email}: {response.status_code} - {response.text[:200]}"
            )
            return None, None
    except Exception as e:
        print(f"❌ 認證錯誤 {email}: {e}")
        return None, None


def create_b2b_product(supplier_token, supplier_id):
    """供應商創建 B2B 商品"""
    url = f"{BASE_URL}/collections/b2b_products/records"
    headers = {
        "Authorization": f"Bearer {supplier_token}",
        "Content-Type": "application/json",
    }

    product_data = {
        "title": "UAT 測試商品 (B2B)",
        "description": "這是用於 UAT 測試的 B2B 商品",
        "base_price": 100.0,
        "capacity": 1000,
        "supplier_id": supplier_id,
        "status": "active",
        "tiered_pricing": json.dumps(
            [{"min_qty": 10, "discount": 0.95}, {"min_qty": 50, "discount": 0.90}]
        ),
    }

    try:
        response = requests.post(url, json=product_data, headers=headers, timeout=10)
        if response.status_code == 200:
            product = response.json()
            print(f"✅ B2B 商品創建成功: {product.get('id')}")
            return product.get("id")
        else:
            print(
                f"❌ B2B 商品創建失敗: {response.status_code} - {response.text[:200]}"
            )
            return None
    except Exception as e:
        print(f"❌ B2B 商品創建錯誤: {e}")
        return None


def create_b2b_order(leader_token, leader_id, product_id):
    """團購主創建 B2B 訂單"""
    url = f"{BASE_URL}/collections/b2b_orders/records"
    headers = {
        "Authorization": f"Bearer {leader_token}",
        "Content-Type": "application/json",
    }

    order_data = {
        "product_id": product_id,
        "leader_id": leader_id,
        "quantity": 25,
        "unit_price": 95.0,
        "total_amount": 2375.0,
        "status": "pending",
        "delivery_address": "台北市大安區測試地址",
    }

    try:
        response = requests.post(url, json=order_data, headers=headers, timeout=10)
        if response.status_code == 200:
            order = response.json()
            print(f"✅ B2B 訂單創建成功: {order.get('id')}")
            return order.get("id")
        else:
            print(
                f"❌ B2B 訂單創建失敗: {response.status_code} - {response.text[:200]}"
            )
            return None
    except Exception as e:
        print(f"❌ B2B 訂單創建錯誤: {e}")
        return None


def update_order_status(supplier_token, order_id, status):
    """供應商更新訂單狀態"""
    url = f"{BASE_URL}/collections/b2b_orders/records/{order_id}"
    headers = {
        "Authorization": f"Bearer {supplier_token}",
        "Content-Type": "application/json",
    }

    update_data = {"status": status}

    try:
        response = requests.patch(url, json=update_data, headers=headers, timeout=10)
        if response.status_code == 200:
            print(f"✅ 訂單狀態更新成功: {order_id} -> {status}")
            return True
        else:
            print(
                f"❌ 訂單狀態更新失敗: {response.status_code} - {response.text[:200]}"
            )
            return False
    except Exception as e:
        print(f"❌ 訂單狀態更新錯誤: {e}")
        return False


def create_b2c_product(supplier_token, supplier_id):
    """供應商創建 B2C 商品"""
    url = f"{BASE_URL}/collections/b2c_products/records"
    headers = {
        "Authorization": f"Bearer {supplier_token}",
        "Content-Type": "application/json",
    }

    product_data = {
        "title": "UAT 測試商品 (B2C)",
        "description": "這是用於 UAT 測試的 B2C 商品",
        "price": 150.0,
        "stock": 500,
        "supplier_id": supplier_id,
        "status": "active",
    }

    try:
        response = requests.post(url, json=product_data, headers=headers, timeout=10)
        if response.status_code == 200:
            product = response.json()
            print(f"✅ B2C 商品創建成功: {product.get('id')}")
            return product.get("id")
        else:
            print(
                f"❌ B2C 商品創建失敗: {response.status_code} - {response.text[:200]}"
            )
            return None
    except Exception as e:
        print(f"❌ B2C 商品創建錯誤: {e}")
        return None


def create_b2c_order(consumer_token, consumer_id, product_id):
    """消費者創建 B2C 訂單"""
    url = f"{BASE_URL}/collections/b2c_orders/records"
    headers = {
        "Authorization": f"Bearer {consumer_token}",
        "Content-Type": "application/json",
    }

    order_data = {
        "product_id": product_id,
        "consumer_id": consumer_id,
        "quantity": 2,
        "unit_price": 150.0,
        "total_amount": 300.0,
        "status": "pending",
        "shipping_address": "台北市大安區消費者地址",
    }

    try:
        response = requests.post(url, json=order_data, headers=headers, timeout=10)
        if response.status_code == 200:
            order = response.json()
            print(f"✅ B2C 訂單創建成功: {order.get('id')}")
            return order.get("id")
        else:
            print(
                f"❌ B2C 訂單創建失敗: {response.status_code} - {response.text[:200]}"
            )
            return None
    except Exception as e:
        print(f"❌ B2C 訂單創建錯誤: {e}")
        return None


def check_payment_records():
    """檢查支付記錄"""
    url = f"{BASE_URL}/collections/payment_records/records"

    try:
        response = requests.get(url, timeout=10)
        if response.status_code == 200:
            records = response.json().get("items", [])
            print(f"✅ 支付記錄檢查: 共 {len(records)} 筆記錄")
            for record in records:
                print(
                    f"   - {record.get('order_id')}: {record.get('amount')} ({record.get('status')})"
                )
            return len(records) > 0
        else:
            print(f"❌ 支付記錄檢查失敗: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ 支付記錄檢查錯誤: {e}")
        return False


def main():
    print("=" * 60)
    print("Phase 9 UAT 端到端集成測試")
    print("=" * 60)

    accounts = load_test_accounts()

    # 1. 供應商認證與商品創建
    print("\n1. 供應商端測試...")
    supplier_token, supplier_id = authenticate_user(
        accounts["supplier"]["email"],
        accounts["supplier"]["password"],
        "suppliers_auth",
    )

    if not supplier_token:
        print("❌ 供應商認證失敗，中止測試")
        return False

    print(f"✅ 供應商認證成功: {supplier_id}")

    b2b_product_id = create_b2b_product(supplier_token, supplier_id)
    if not b2b_product_id:
        print("❌ B2B 商品創建失敗，中止測試")
        return False

    # 2. 團購主認證與下單
    print("\n2. 團購主端測試...")
    leader_token, leader_id = authenticate_user(
        accounts["leader"]["email"], accounts["leader"]["password"], "leaders_auth"
    )

    if not leader_token:
        print("❌ 團購主認證失敗，中止測試")
        return False

    print(f"✅ 團購主認證成功: {leader_id}")

    b2b_order_id = create_b2b_order(leader_token, leader_id, b2b_product_id)
    if not b2b_order_id:
        print("❌ B2B 訂單創建失敗，中止測試")
        return False

    # 3. 供應商訂單管理
    print("\n3. 供應商訂單管理測試...")
    if not update_order_status(supplier_token, b2b_order_id, "confirmed"):
        print("❌ 訂單確認失敗")
        return False

    if not update_order_status(supplier_token, b2b_order_id, "shipped"):
        print("❌ 訂單出貨狀態更新失敗")
        return False

    if not update_order_status(supplier_token, b2b_order_id, "delivered"):
        print("❌ 訂單送達狀態更新失敗")
        return False

    # 4. B2C 流程測試
    print("\n4. B2C 流程測試...")
    b2c_product_id = create_b2c_product(supplier_token, supplier_id)
    if not b2c_product_id:
        print("❌ B2C 商品創建失敗")
        return False

    # 5. 消費者認證與下單
    consumer_token, consumer_id = authenticate_user(
        accounts["consumer"]["email"],
        accounts["consumer"]["password"],
        "consumers_auth",
    )

    if not consumer_token:
        print("❌ 消費者認證失敗")
        return False

    print(f"✅ 消費者認證成功: {consumer_id}")

    b2c_order_id = create_b2c_order(consumer_token, consumer_id, b2c_product_id)
    if not b2c_order_id:
        print("❌ B2C 訂單創建失敗")
        return False

    # 6. 支付記錄檢查
    print("\n5. 支付記錄檢查...")
    if not check_payment_records():
        print("⚠️  支付記錄檢查未通過，但繼續測試")

    print("\n" + "=" * 60)
    print("✅ UAT 端到端集成測試完成！")
    print("=" * 60)

    # 輸出測試摘要
    print("\n測試摘要:")
    print(f"  - 供應商 ID: {supplier_id}")
    print(f"  - B2B 商品 ID: {b2b_product_id}")
    print(f"  - 團購主 ID: {leader_id}")
    print(f"  - B2B 訂單 ID: {b2b_order_id}")
    print(f"  - B2C 商品 ID: {b2c_product_id}")
    print(f"  - 消費者 ID: {consumer_id}")
    print(f"  - B2C 訂單 ID: {b2c_order_id}")

    return True


if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
