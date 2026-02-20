#!/usr/bin/env python3
"""
捕獲 PocketBase 登錄 token
"""

from playwright.sync_api import sync_playwright
import json
import sys


def capture_auth_token(email, password):
    """監聽網絡請求捕獲認證 token"""

    captured_token = None

    def on_response(response):
        """監聽響應，尋找認證 token"""
        nonlocal captured_token

        url = response.url
        status = response.status

        # 檢查是否為認證端點
        if "auth" in url.lower() or status == 200:
            try:
                # 嘗試解析 JSON 響應
                body = response.body()
                if body:
                    data = json.loads(body)
                    # 檢查是否包含 token
                    if "token" in data:
                        captured_token = data["token"]
                        print(f"從響應中找到 token: {captured_token[:50]}...")
                        print(f"來源 URL: {url}")
                    elif "access_token" in data:
                        captured_token = data["access_token"]
                        print(f"從響應中找到 access_token: {captured_token[:50]}...")
                        print(f"來源 URL: {url}")
                    elif "Authorization" in response.headers:
                        auth_header = response.headers["Authorization"]
                        if auth_header.startswith("Bearer "):
                            captured_token = auth_header[7:]
                            print(
                                f"從 Authorization 頭找到 token: {captured_token[:50]}..."
                            )
            except:
                pass

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context()
        page = context.new_page()

        # 監聽所有響應
        page.on("response", on_response)

        try:
            print("訪問 PocketBase dashboard...")
            page.goto("http://localhost:8090/_/")
            page.wait_for_load_state("networkidle")

            # 查找登錄表單元素
            email_input = page.locator('input[type="email"], input[name="email"]').first
            password_input = page.locator('input[type="password"]').first
            submit_button = page.locator('button[type="submit"]').first

            if email_input.count() == 0:
                # 嘗試其他選擇器
                email_input = page.locator('input:below(:text("Email"))').first
                password_input = page.locator('input:below(:text("Password"))').first
                submit_button = page.locator(
                    'button:has-text("Sign in"), button:has-text("Login")'
                ).first

            if email_input.count() == 0:
                # 輸出頁面 HTML 以便調試
                print("找不到登錄表單，輸出頁面片段...")
                content = page.content()
                print(content[:2000])
                # 檢查是否已登錄
                if "/auth" not in page.url:
                    print("可能已登錄，嘗試訪問 API 頁面...")
                    # 嘗試訪問 collections 頁面
                    page.goto("http://localhost:8090/_/#/collections")
                    page.wait_for_load_state("networkidle")
                    # 檢查是否有 token
                    token = page.evaluate("() => localStorage.getItem('pb_auth_token')")
                    if token:
                        captured_token = token
                return captured_token

            # 填寫登錄表單
            print(f"填寫 email: {email}")
            email_input.fill(email)

            print(f"填寫 password: {'*' * len(password)}")
            password_input.fill(password)

            print("點擊登錄按鈕")
            submit_button.click()

            # 等待登錄完成
            page.wait_for_load_state("networkidle")

            # 等待一小段時間讓請求完成
            page.wait_for_timeout(3000)

            # 檢查是否成功登錄
            if "auth" not in page.url.lower():
                print("登錄成功!")
            else:
                print(f"登錄後 URL: {page.url}")

            # 如果尚未捕獲到 token，嘗試其他方法
            if not captured_token:
                print("嘗試從 localStorage 獲取 token...")
                token = page.evaluate("""
                    () => {
                        // 嘗試所有可能的 localStorage key
                        const keys = [];
                        for (let i = 0; i < localStorage.length; i++) {
                            keys.push(localStorage.key(i));
                        }
                        console.log('LocalStorage keys:', keys);
                        
                        // 查找包含 auth 或 token 的 key
                        for (const key of keys) {
                            if (key.toLowerCase().includes('auth') || key.toLowerCase().includes('token')) {
                                return localStorage.getItem(key);
                            }
                        }
                        return null;
                    }
                """)

                if token:
                    captured_token = token
                    print(f"從 localStorage 找到 token: {token[:50]}...")

                # 嘗試從 cookies 獲取
                if not captured_token:
                    cookies = context.cookies()
                    for cookie in cookies:
                        if (
                            "token" in cookie["name"].lower()
                            or "auth" in cookie["name"].lower()
                        ):
                            captured_token = cookie["value"]
                            print(
                                f"從 cookie 找到 token: {cookie['name']} = {cookie['value'][:50]}..."
                            )
                            break

            return captured_token

        except Exception as e:
            print(f"錯誤: {e}")
            import traceback

            traceback.print_exc()
            return None
        finally:
            browser.close()


if __name__ == "__main__":
    email = "admin@test.com"
    password = "admin123"

    print(f"嘗試捕獲 {email} 的認證 token...")
    token = capture_auth_token(email, password)

    if token:
        print(f"\n成功捕獲 token:")
        print(token)
        print(f"\nToken 長度: {len(token)} 字符")

        # 保存 token 到文件
        with open("/tmp/pocketbase_admin_token.txt", "w") as f:
            f.write(token)
        print("Token 已保存到 /tmp/pocketbase_admin_token.txt")

        # 測試 token 是否有效
        print("\n測試 token 有效性...")
        import requests

        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        }
        try:
            response = requests.get(
                "http://localhost:8090/api/collections", headers=headers, timeout=5
            )
            print(f"API 測試響應: {response.status_code}")
            if response.status_code == 200:
                print("✅ Token 有效!")
            else:
                print(f"❌ Token 無效: {response.text[:200]}")
        except Exception as e:
            print(f"❌ API 測試錯誤: {e}")
    else:
        print("未能捕獲 token")
        sys.exit(1)
