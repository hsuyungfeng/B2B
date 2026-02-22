#!/usr/bin/env python3
"""
使用 Playwright 獲取 PocketBase 管理員 token
"""

from playwright.sync_api import sync_playwright
import sys
import time


def get_admin_token(email, password):
    """使用 Playwright 登錄 PocketBase dashboard 並獲取管理員 token"""

    with sync_playwright() as p:
        # 啟動瀏覽器（headless 模式）
        browser = p.chromium.launch(headless=True)
        context = browser.new_context()
        page = context.new_page()

        try:
            print(f"訪問 PocketBase dashboard: http://localhost:8090/_/")
            page.goto("http://localhost:8090/_/")

            # 等待頁面加載
            page.wait_for_load_state("networkidle")
            time.sleep(2)

            # 檢查是否在登錄頁面
            page_content = page.content()

            # 查找登錄表單元素
            # 嘗試找到 email 輸入框
            email_input = page.locator(
                'input[type="email"], input[name="email"], input[placeholder*="email"], input[placeholder*="Email"]'
            ).first
            password_input = page.locator(
                'input[type="password"], input[name="password"]'
            ).first
            submit_button = page.locator(
                'button[type="submit"], button:has-text("Sign in"), button:has-text("Login")'
            ).first

            if email_input.count() == 0 or password_input.count() == 0:
                # 可能已經登錄，檢查 dashboard
                print("未找到登錄表單，可能已登錄或頁面結構不同")
                # 嘗試從 localStorage 獲取 token
                token = page.evaluate("() => localStorage.getItem('pocketbase_auth')")
                if token:
                    print(f"從 localStorage 找到 token: {token[:50]}...")
                    return token
                else:
                    # 截圖以便調試
                    page.screenshot(path="/tmp/pocketbase_login_debug.png")
                    print("截圖保存到 /tmp/pocketbase_login_debug.png")
                    # 輸出頁面 HTML 片段以便調試
                    print("頁面標題:", page.title())
                    print("頁面 URL:", page.url)
                    print("頁面前 1000 字符:", page_content[:1000])
                    return None

            # 填寫登錄表單
            print(f"填寫 email: {email}")
            email_input.fill(email)
            time.sleep(0.5)

            print(f"填寫 password: {'*' * len(password)}")
            password_input.fill(password)
            time.sleep(0.5)

            print("點擊登錄按鈕")
            submit_button.click()

            # 等待登錄成功
            page.wait_for_load_state("networkidle")
            time.sleep(2)

            # 檢查登錄是否成功
            current_url = page.url
            if "/_/" in current_url and "auth" not in current_url.lower():
                print("登錄成功!")
            else:
                print(f"登錄後 URL: {current_url}")

            # 從 localStorage 獲取 token
            print("嘗試從 localStorage 獲取 token...")
            token = page.evaluate("() => localStorage.getItem('pocketbase_auth')")

            if token:
                print(f"成功獲取管理員 token: {token[:50]}...")
                return token
            else:
                print("未在 localStorage 中找到 token，嘗試其他方法...")
                # 嘗試從 cookies 獲取
                cookies = context.cookies()
                for cookie in cookies:
                    if (
                        "token" in cookie["name"].lower()
                        or "auth" in cookie["name"].lower()
                    ):
                        print(
                            f"從 cookie 找到 token: {cookie['name']} = {cookie['value'][:50]}..."
                        )
                        return cookie["value"]

                # 輸出調試信息
                print("Cookies:", cookies)
                page.screenshot(path="/tmp/pocketbase_dashboard_debug.png")
                print("截圖保存到 /tmp/pocketbase_dashboard_debug.png")

                return None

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

    print(f"嘗試使用 {email} 登錄 PocketBase...")
    token = get_admin_token(email, password)

    if token:
        print(f"\n成功獲取管理員 token:")
        print(token)
        print(f"\nToken 長度: {len(token)} 字符")

        # 保存 token 到文件供其他腳本使用
        with open("/tmp/pocketbase_admin_token.txt", "w") as f:
            f.write(token)
        print("Token 已保存到 /tmp/pocketbase_admin_token.txt")
    else:
        print("未能獲取管理員 token")
        sys.exit(1)
