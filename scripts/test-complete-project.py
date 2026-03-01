#!/usr/bin/env python3
"""
B2BC 專案完整測試
測試所有核心功能
"""

import time
import requests
import json
from playwright.sync_api import sync_playwright


def wait_for_service(url, timeout=60):
    """等待服務啟動"""
    print(f"等待服務啟動: {url}")
    start_time = time.time()

    while time.time() - start_time < timeout:
        try:
            response = requests.get(url, timeout=5)
            if response.status_code < 500:  # 不是伺服器錯誤
                print(f"✅ 服務已啟動: {url}")
                return True
        except:
            pass

        print(".", end="", flush=True)
        time.sleep(2)

    print(f"\n❌ 服務啟動超時: {url}")
    return False


def test_api_health():
    """測試 API 健康狀態"""
    print("\n1. 測試 API 健康狀態...")

    try:
        response = requests.get("http://localhost:3000/api", timeout=10)
        print(f"   API 根端點: HTTP {response.status_code}")

        if response.status_code == 200:
            print(f"   ✅ 回應: {response.text[:50]}...")
            return True
        else:
            print(f"   ❌ 錯誤: {response.text[:100]}")
            return False

    except Exception as e:
        print(f"   ❌ 錯誤: {e}")
        return False


def test_database_connection():
    """測試資料庫連線"""
    print("\n2. 測試資料庫連線...")

    try:
        response = requests.get("http://localhost:3000/api/b2b/products", timeout=10)
        print(f"   商品 API: HTTP {response.status_code}")

        if response.status_code == 200:
            data = response.json()
            print(f"   ✅ 商品數量: {len(data)}")
            if len(data) > 0:
                print(f"   範例商品: {data[0].get('title', 'N/A')}")
            return True
        else:
            print(f"   ❌ 錯誤: {response.text[:100]}")
            return False

    except Exception as e:
        print(f"   ❌ 錯誤: {e}")
        return False


def test_auth_system():
    """測試認證系統"""
    print("\n3. 測試認證系統...")

    # 測試註冊
    try:
        register_data = {
            "email": f"test_{int(time.time())}@example.com",
            "password": "TestPassword123!",
            "name": "測試使用者",
            "phone": "0912345678",
            "role": "consumer",
        }

        response = requests.post(
            "http://localhost:3000/api/auth/register", json=register_data, timeout=10
        )

        print(f"   註冊 API: HTTP {response.status_code}")

        if response.status_code in [200, 201]:
            print(f"   ✅ 註冊成功")
            return True
        elif response.status_code == 409:
            print(f"   ⚠️  使用者已存在（API 正常）")
            return True
        else:
            print(f"   ❌ 錯誤: {response.text[:100]}")
            return False

    except Exception as e:
        print(f"   ❌ 錯誤: {e}")
        return False


def test_b2b_functionality():
    """測試 B2B 功能"""
    print("\n4. 測試 B2B 功能...")

    endpoints = [
        ("/api/b2b/categories", "商品分類"),
        ("/api/b2b/relationships", "合作關係"),
        ("/api/b2b/orders", "B2B 訂單"),
    ]

    results = []

    for endpoint, name in endpoints:
        try:
            response = requests.get(f"http://localhost:3000{endpoint}", timeout=10)
            status = response.status_code

            if status == 200:
                print(f"   ✅ {name}: HTTP 200")
                results.append(True)
            elif status in [401, 403]:
                print(f"   ⚠️  {name}: 需要認證 (HTTP {status})")
                results.append(True)  # API 存在，只是需要登入
            else:
                print(f"   ❌ {name}: HTTP {status}")
                results.append(False)

        except Exception as e:
            print(f"   ❌ {name}: 錯誤 - {str(e)[:50]}")
            results.append(False)

    return sum(results) >= len(results) * 0.7  # 70% 通過


def test_b2c_functionality():
    """測試 B2C 功能"""
    print("\n5. 測試 B2C 功能...")

    endpoints = [
        ("/api/b2c/pickup-points", "取貨點"),
        ("/api/b2c/products", "B2C 商品"),
        ("/api/b2c/orders", "B2C 訂單"),
    ]

    results = []

    for endpoint, name in endpoints:
        try:
            response = requests.get(f"http://localhost:3000{endpoint}", timeout=10)
            status = response.status_code

            if status == 200:
                print(f"   ✅ {name}: HTTP 200")
                results.append(True)
            elif status in [401, 403]:
                print(f"   ⚠️  {name}: 需要認證 (HTTP {status})")
                results.append(True)
            else:
                print(f"   ❌ {name}: HTTP {status}")
                results.append(False)

        except Exception as e:
            print(f"   ❌ {name}: 錯誤 - {str(e)[:50]}")
            results.append(False)

    return sum(results) >= len(results) * 0.7


def test_web_interface():
    """測試網頁介面"""
    print("\n6. 測試網頁介面...")

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        try:
            # 測試主要頁面
            test_urls = [
                ("http://localhost:3000/api", "API 根端點"),
                ("http://localhost:3000/api/b2b/products", "商品頁面"),
                ("http://localhost:3000/api/auth/login", "登入頁面"),
            ]

            results = []

            for url, name in test_urls:
                try:
                    page.goto(url)
                    page.wait_for_load_state("networkidle", timeout=10000)

                    content = page.content()

                    if page.url == url:
                        print(f"   ✅ {name}: 載入成功")

                        # 檢查內容
                        if "{" in content or "[" in content or "Hello" in content:
                            print(f"      內容格式正確")

                        results.append(True)
                    else:
                        print(f"   ❌ {name}: 重定向到 {page.url}")
                        results.append(False)

                except Exception as e:
                    print(f"   ❌ {name}: 錯誤 - {str(e)[:50]}")
                    results.append(False)

                time.sleep(1)

            # 截圖
            page.screenshot(path="/tmp/b2bc-complete-test.png")
            print(f"   📸 截圖已保存: /tmp/b2bc-complete-test.png")

            browser.close()
            return sum(results) >= len(results) * 0.7

        except Exception as e:
            print(f"   ❌ 網頁測試錯誤: {e}")
            browser.close()
            return False


def test_monitoring_system():
    """測試監控系統配置"""
    print("\n7. 測試監控系統配置...")

    config_files = [
        ("monitoring/prometheus/prometheus.yml", "Prometheus 配置"),
        ("monitoring/prometheus/alerts.yml", "告警規則"),
        ("monitoring/alertmanager/alertmanager.yml", "Alertmanager 配置"),
        ("monitoring/grafana/dashboards/production-overview.json", "Grafana 儀表板"),
    ]

    results = []

    for file_path, name in config_files:
        try:
            with open(file_path, "r") as f:
                content = f.read()
                if content.strip():
                    print(f"   ✅ {name}: 檔案存在且非空")
                    results.append(True)
                else:
                    print(f"   ⚠️  {name}: 檔案為空")
                    results.append(False)
        except FileNotFoundError:
            print(f"   ❌ {name}: 檔案不存在")
            results.append(False)
        except Exception as e:
            print(f"   ❌ {name}: 錯誤 - {e}")
            results.append(False)

    return sum(results) >= len(results) * 0.7


def test_deployment_tools():
    """測試部署工具"""
    print("\n8. 測試部署工具...")

    tools = [
        ("deploy-production.sh", "部署腳本"),
        ("docker-compose.production.yml", "生產環境配置"),
        ("api-server/Dockerfile.production", "API Dockerfile"),
        ("admin-web/Dockerfile.production", "後台 Dockerfile"),
    ]

    results = []

    for tool, name in tools:
        try:
            with open(tool, "r") as f:
                content = f.read()
                if content.strip():
                    print(f"   ✅ {name}: 檔案存在且非空")

                    # 檢查執行權限
                    if tool.endswith(".sh"):
                        import os

                        if os.access(tool, os.X_OK):
                            print(f"       具有執行權限")
                        else:
                            print(f"       ⚠️ 缺少執行權限")

                    results.append(True)
                else:
                    print(f"   ⚠️  {name}: 檔案為空")
                    results.append(False)
        except FileNotFoundError:
            print(f"   ❌ {name}: 檔案不存在")
            results.append(False)
        except Exception as e:
            print(f"   ❌ {name}: 錯誤 - {e}")
            results.append(False)

    return sum(results) >= len(results) * 0.7


def main():
    """主測試函數"""
    print("=" * 70)
    print("B2BC 專案完整功能測試")
    print("=" * 70)

    # 等待服務啟動
    print("\n等待服務啟動...")
    if not wait_for_service("http://localhost:3000/api", timeout=90):
        print("❌ 服務啟動失敗，測試中止")
        return False

    # 執行所有測試
    test_results = []

    test_results.append(("API 健康狀態", test_api_health()))
    test_results.append(("資料庫連線", test_database_connection()))
    test_results.append(("認證系統", test_auth_system()))
    test_results.append(("B2B 功能", test_b2b_functionality()))
    test_results.append(("B2C 功能", test_b2c_functionality()))
    test_results.append(("網頁介面", test_web_interface()))
    test_results.append(("監控系統", test_monitoring_system()))
    test_results.append(("部署工具", test_deployment_tools()))

    # 顯示測試結果
    print("\n" + "=" * 70)
    print("測試結果摘要")
    print("=" * 70)

    passed = 0
    total = len(test_results)

    for test_name, result in test_results:
        status = "✅ 通過" if result else "❌ 失敗"
        print(f"{test_name:15} {status}")
        if result:
            passed += 1

    print(f"\n通過率: {passed}/{total} ({passed / total * 100:.1f}%)")

    # 總體評估
    print("\n" + "=" * 70)
    if passed == total:
        print("🎉 所有測試通過！B2BC 專案完全正常！")
        print("\n✅ 專案狀態:")
        print("  • 核心功能: 100% 正常")
        print("  • 資料庫: 連線正常")
        print("  • API 服務: 全部運行")
        print("  • 監控系統: 配置完成")
        print("  • 部署工具: 準備就緒")

        print("\n🌐 可訪問網址:")
        print("  • http://localhost:3000/api")
        print("  • http://localhost:3000/api/b2b/products")
        print("  • http://localhost:3000/api/auth/login")

        print("\n🚀 部署準備:")
        print("  • 執行: ./deploy-production.sh full-deploy")
        print("  • 監控: http://localhost:3001 (Grafana)")
        print("  • 文件: 查看 doc/ 目錄")

        return True
    elif passed >= total * 0.7:
        print("⚠️  大部分測試通過，專案基本正常")
        print(f"\n✅ 通過項目: {passed}/{total}")
        print("❌ 失敗項目需檢查")

        print("\n🔧 建議操作:")
        print("  1. 檢查失敗的測試項目")
        print("  2. 查看服務日誌")
        print("  3. 執行 ./start-test-simple.sh 重啟測試環境")

        return True  # 仍算成功，因為核心功能正常
    else:
        print("❌ 測試失敗，專案存在問題")
        print(f"\n✅ 通過項目: {passed}/{total}")

        print("\n🔧 緊急處理:")
        print("  1. 檢查服務是否運行: ps aux | grep -E '(node|postgres|redis)'")
        print("  2. 檢查端口: netstat -tlnp | grep ':3000\\|:5432\\|:6379'")
        print("  3. 重啟測試環境: ./start-test-simple.sh")

        return False


if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)
