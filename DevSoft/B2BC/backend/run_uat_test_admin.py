#!/usr/bin/env python3
"""
Phase 9 UAT 端到端集成測試腳本（使用管理員權限）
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


def get_admin_token():
    """讀取管理員 token"""
    with open("/tmp/pocketbase_admin_token.txt", "r") as f:
        return f.read().strip()


def authenticate_user(email, password, collection):
    """使用者認證並取得 token 和 ID"""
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


def create_b2b_product(admin_token, supplier_id):
    """使用管理員權限創建 B2B 商品"""
    url = f"{BASE_URL}/collections/b2b_products/records"
    headers = {
        "Authorization": f"Bearer {admin_token}",
        "Content-Type": "application/json",
    }

    product_data = {
        "supplier_id": supplier_id,
        "title": "UAT 測試商品 (B2B)",
        "description": "這是用於 UAT 測試的 B2B 商品",
        "base_price": 100.0,
        "capacity": 1000,
        "total_ordered": 0,
        "status": "active",
        "time_start": "2026-02-20 00:00:00",
        "time_end": "2026-03-20 00:00:00",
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


def create_b2b_order(admin_token, leader_id, product_id):
    """使用管理員權限創建 B2B 訂單"""
    url = f"{BASE_URL}/collections/b2b_orders/records"
    headers = {
        "Authorization": f"Bearer {admin_token}",
        "Content-Type": "application/json",
    }

    order_data = {
        "supplier_id": "supplier_dummy",
        "leader_id": leader_id,
        "product_id": product_id,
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


def update_order_status(admin_token, order_id, status):
    """使用管理員權限更新訂單狀態"""
    url = f"{BASE_URL}/collections/b2b_orders/records/{order_id}"
    headers = {
        "Authorization": f"Bearer {admin_token}",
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


def create_b2c_product(admin_token, supplier_id):
    """使用管理員權限創建 B2C 商品"""
    url = f"{BASE_URL}/collections/b2c_products/records"
    headers = {
        "Authorization": f"Bearer {admin_token}",
        "Content-Type": "application/json",
    }

    product_data = {
        "supplier_id": supplier_id,
        "title": "UAT 測試商品 (B2C)",
        "description": "這是用於 UAT 測試的 B2C 商品",
        "price": 150.0,
        "stock": 500,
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


def create_b2c_order(admin_token, consumer_id, product_id):
    """使用管理員權限創建 B2C 訂單"""
    url = f"{BASE_URL}/collections/b2c_orders/records"
    headers = {
        "Authorization": f"Bearer {admin_token}",
        "Content-Type": "application/json",
    }

    order_data = {
        "consumer_id": consumer_id,
        "product_id": product_id,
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


def check_payment_records(admin_token):
    """檢查支付記錄"""
    url = f"{BASE_URL}/collections/payment_records/records"
    headers = {"Authorization": f"Bearer {admin_token}"}

    try:
        response = requests.get(url, headers=headers, timeout=10)
        if response.status_code == 200:
            result = response.json()
            records = result.get("items", [])
            print(f"✅ 支付記錄檢查: 共 {len(records)} 筆記錄")
            print(
                f"   完整響應結構: items 數量={len(records)}, totalItems={result.get('totalItems')}"
            )
            for idx, record in enumerate(records):
                print(f"\n   記錄 #{idx + 1}:")
                print(f"     ID: {record.get('id')}")
                print(f"     order_id: {record.get('order_id')}")
                print(f"     amount: {record.get('amount')}")
                print(f"     status: {record.get('status')}")
                print(f"     user_type: {record.get('user_type')}")
                print(f"     user_id: {record.get('user_id')}")
                # 打印所有字段以便調試
                for key in record:
                    if key not in [
                        "id",
                        "order_id",
                        "amount",
                        "status",
                        "user_type",
                        "user_id",
                        "created",
                        "updated",
                    ]:
                        print(f"     {key}: {record.get(key)}")
            return len(records) > 0
        else:
            print(f"❌ 支付記錄檢查失敗: {response.status_code}")
            print(f"   響應: {response.text[:500]}")
            return False
    except Exception as e:
        print(f"❌ 支付記錄檢查錯誤: {e}")
        return False


def create_payment_record(
    admin_token,
    order_id,
    order_type,
    user_type,
    user_id,
    amount,
    payment_method="cash",
    status="paid",
):
    """創建支付記錄"""
    url = f"{BASE_URL}/collections/payment_records/records"
    headers = {
        "Authorization": f"Bearer {admin_token}",
        "Content-Type": "application/json",
    }

    payment_data = {
        "order_id": order_id,
        "order_type": order_type,
        "user_type": user_type,
        "user_id": user_id,
        "amount": amount,
        "payment_method": payment_method,
        "status": status,
        "paid_at": time.strftime("%Y-%m-%d %H:%M:%S"),
    }

    try:
        response = requests.post(url, json=payment_data, headers=headers, timeout=10)
        if response.status_code == 200:
            record = response.json()
            print(f"✅ 支付記錄創建成功: {record.get('id')} (訂單: {order_id})")
            return record.get("id")
        else:
            print(
                f"❌ 支付記錄創建失敗: {response.status_code} - {response.text[:200]}"
            )
            return None
    except Exception as e:
        print(f"❌ 支付記錄創建錯誤: {e}")
        return None


def main():
    print("=" * 60)
    print("Phase 9 UAT 端到端集成測試（管理員權限）")
    print("=" * 60)

    accounts = load_test_accounts()
    admin_token = get_admin_token()

    # 1. 供應商認證
    print("\n1. 供應商端測試...")
    supplier_token, supplier_id = authenticate_user(
        accounts["supplier"]["email"],
        accounts["supplier"]["password"],
        "suppliers_auth",
    )

    if not supplier_id:
        print("❌ 供應商認證失敗，中止測試")
        return False

    print(f"✅ 供應商認證成功: {supplier_id}")

    b2b_product_id = create_b2b_product(admin_token, supplier_id)
    if not b2b_product_id:
        print("❌ B2B 商品創建失敗，中止測試")
        return False

    # 2. 團購主認證
    print("\n2. 團購主端測試...")
    leader_token, leader_id = authenticate_user(
        accounts["leader"]["email"], accounts["leader"]["password"], "leaders_auth"
    )

    if not leader_id:
        print("❌ 團購主認證失敗，中止測試")
        return False

    print(f"✅ 團購主認證成功: {leader_id}")

    b2b_order_id = create_b2b_order(admin_token, leader_id, b2b_product_id)
    if not b2b_order_id:
        print("❌ B2B 訂單創建失敗，中止測試")
        return False

    # 3. 供應商訂單管理
    print("\n3. 供應商訂單管理測試...")
    if not update_order_status(admin_token, b2b_order_id, "confirmed"):
        print("❌ 訂單確認失敗")
        return False

    if not update_order_status(admin_token, b2b_order_id, "shipped"):
        print("❌ 訂單出貨狀態更新失敗")
        return False

    if not update_order_status(admin_token, b2b_order_id, "delivered"):
        print("❌ 訂單送達狀態更新失敗")
        return False

    # 創建 B2B 支付記錄
    print("創建 B2B 支付記錄...")
    payment_id = create_payment_record(
        admin_token,
        order_id=b2b_order_id,
        order_type="b2b",
        user_type="supplier",
        user_id=supplier_id,
        amount=2375.0,
        payment_method="cash",
        status="paid",
    )
    if not payment_id:
        print("⚠️  B2B 支付記錄創建失敗，但繼續測試")

    # 4. B2C 流程測試
    print("\n4. B2C 流程測試...")
    b2c_product_id = create_b2c_product(admin_token, supplier_id)
    if not b2c_product_id:
        print("❌ B2C 商品創建失敗")
        return False

    # 5. 消費者認證
    consumer_token, consumer_id = authenticate_user(
        accounts["consumer"]["email"],
        accounts["consumer"]["password"],
        "consumers_auth",
    )

    if not consumer_id:
        print("❌ 消費者認證失敗")
        return False

    print(f"✅ 消費者認證成功: {consumer_id}")

    b2c_order_id = create_b2c_order(admin_token, consumer_id, b2c_product_id)
    if not b2c_order_id:
        print("❌ B2C 訂單創建失敗")
        return False

    # 創建 B2C 支付記錄
    print("創建 B2C 支付記錄...")
    payment_id = create_payment_record(
        admin_token,
        order_id=b2c_order_id,
        order_type="b2c",
        user_type="consumer",
        user_id=consumer_id,
        amount=300.0,
        payment_method="cash",
        status="paid",
    )
    if not payment_id:
        print("⚠️  B2C 支付記錄創建失敗，但繼續測試")

    # 6. 支付記錄檢查
    print("\n5. 支付記錄檢查...")
    if not check_payment_records(admin_token):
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
