#!/usr/bin/env python3
import json
from playwright.sync_api import sync_playwright

BASE_URL = "http://localhost:5173"

pages_to_test = [
    {"path": "/login", "name": "Login Page"},
    {"path": "/", "name": "Dashboard"},
    {"path": "/notifications", "name": "Notifications"},
    {"path": "/users", "name": "Users (Super Admin)"},
    {"path": "/settings", "name": "Settings (Super Admin)"},
    {"path": "/settlement", "name": "Settlement (Super Admin)"},
    {"path": "/products", "name": "Products (Supplier)"},
    {"path": "/orders", "name": "Orders (Supplier)"},
    {"path": "/payments", "name": "Payments (Supplier)"},
    {"path": "/supplier-settlement", "name": "Supplier Settlement"},
    {"path": "/profile", "name": "Profile (Supplier)"},
    {"path": "/b2b-purchase", "name": "B2B Purchase (Leader)"},
    {"path": "/b2c-products", "name": "B2C Products (Leader)"},
    {"path": "/leader-orders", "name": "Leader Orders"},
    {"path": "/pickup-points", "name": "Pickup Points"},
    {"path": "/leader-profile", "name": "Leader Profile"},
]


def test_pages():
    results = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context()
        page = context.new_page()

        for page_info in pages_to_test:
            url = f"{BASE_URL}{page_info['path']}"
            console_errors = []

            def handle_console(msg):
                if msg.type == "error":
                    console_errors.append(msg.text)

            page.on("console", handle_console)

            try:
                response = page.goto(url, wait_until="networkidle", timeout=15000)
                status = response.status if response else 0

                results.append(
                    {
                        "name": page_info["name"],
                        "path": page_info["path"],
                        "status": status,
                        "console_errors": console_errors[:3],
                        "success": status < 400 and len(console_errors) == 0,
                    }
                )
                print(f"✓ {page_info['name']} ({page_info['path']}) - Status: {status}")
            except Exception as e:
                results.append(
                    {
                        "name": page_info["name"],
                        "path": page_info["path"],
                        "status": 0,
                        "console_errors": [str(e)][:3],
                        "success": False,
                    }
                )
                print(
                    f"✗ {page_info['name']} ({page_info['path']}) - Error: {str(e)[:50]}"
                )

        browser.close()

    return results


if __name__ == "__main__":
    print("=" * 60)
    print("B2BC Admin Web - All Pages Test")
    print("=" * 60)

    results = test_pages()

    print("\n" + "=" * 60)
    print("TEST RESULTS SUMMARY")
    print("=" * 60)

    success_count = sum(1 for r in results if r["success"])
    total_count = len(results)

    print(f"Total: {total_count} pages")
    print(f"Passed: {success_count}")
    print(f"Failed: {total_count - success_count}")
    print(f"Success Rate: {success_count / total_count * 100:.1f}%\n")

    failed = [r for r in results if not r["success"]]
    if failed:
        print("FAILED PAGES:")
        for r in failed:
            print(
                f"  - {r['name']}: {r['console_errors'][0] if r['console_errors'] else 'Unknown error'}"
            )

    with open("/tmp/page-test-results.json", "w") as f:
        json.dump(results, f, indent=2)

    print("\nDetailed results saved to /tmp/page-test-results.json")
