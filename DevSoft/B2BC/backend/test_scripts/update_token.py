#!/usr/bin/env python3
"""
更新 create_collections.py 中的 token
"""

import re
import sys
import os


def update_token_in_file(filepath, new_token):
    """更新文件中的 TOKEN 變量"""

    with open(filepath, "r") as f:
        content = f.read()

    # 尋找 TOKEN = "..." 模式
    pattern = r'(TOKEN\s*=\s*")[^"]+(")'
    replacement = rf"\1{new_token}\2"

    new_content = re.sub(pattern, replacement, content)

    if new_content == content:
        # 嘗試其他模式
        pattern = r'(TOKEN\s*=\s*"""[^"]+""")'
        # 簡單替換整行
        lines = content.split("\n")
        for i, line in enumerate(lines):
            if line.strip().startswith("TOKEN = "):
                lines[i] = f'TOKEN = "{new_token}"'
                new_content = "\n".join(lines)
                break

    with open(filepath, "w") as f:
        f.write(new_content)

    print(f"已更新 {filepath} 中的 TOKEN")
    return True


if __name__ == "__main__":
    # 讀取新 token
    token_file = "/tmp/pocketbase_admin_token.txt"
    if not os.path.exists(token_file):
        print(f"Token 文件不存在: {token_file}")
        sys.exit(1)

    with open(token_file, "r") as f:
        new_token = f.read().strip()

    print(f"新 token 長度: {len(new_token)} 字符")
    print(f"新 token 前 50 字符: {new_token[:50]}...")

    # 更新 create_collections.py
    collections_file = "/home/amd/DevSoft/B2BC/backend/create_collections.py"
    if not os.path.exists(collections_file):
        print(f"文件不存在: {collections_file}")
        sys.exit(1)

    # 備份原文件
    import shutil

    backup_file = collections_file + ".backup"
    shutil.copy2(collections_file, backup_file)
    print(f"已創建備份: {backup_file}")

    # 更新 token
    update_token_in_file(collections_file, new_token)

    print("\n執行 create_collections.py...")
    os.chdir(os.path.dirname(collections_file))
    os.system("python3 create_collections.py")
