#!/usr/bin/env python3
"""
Legacy PHP MySQL 資料遷移到 PocketBase PostgreSQL
簡化版本 - 需根據實際環境調整
"""

import json
import os
import sys
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()


def load_mapping_config(mapping_file="legacy-mapping.json"):
    """載入資料映射配置"""
    with open(mapping_file, "r") as f:
        return json.load(f)


def print_migration_summary(config):
    """顯示遷移摘要"""
    print("=== Legacy PHP MySQL 資料遷移摘要 ===")
    print(f"來源資料庫: {config['source_mysql']['database']}")
    print(f"目標資料庫: gemin (PostgreSQL)")
    print(f"映射表格數: {len(config['mappings'])}")
    print()

    for mapping in config["mappings"]:
        print(f"  {mapping['source_table']} → {mapping['target_collection']}")

    print("\n注意事項:")
    print("1. 需要安裝 Python 依賴: pip install mysql-connector-python psycopg2-binary")
    print("2. 需要設定環境變數: LEGACY_MYSQL_PASSWORD, POSTGRES_PASSWORD")
    print("3. 建議先執行測試遷移: python3 migrate-legacy-php-data.py --test")


def create_sample_mapping_file():
    """建立範例映射配置檔案"""
    sample_config = {
        "source_mysql": {
            "host": "localhost",
            "port": 3306,
            "database": "legacy_ceo",
            "user": "root",
            "password": "${LEGACY_MYSQL_PASSWORD}",
        },
        "mappings": [
            {
                "source_table": "ceo_product",
                "target_collection": "b2b_products",
                "field_mappings": {
                    "id": "id",
                    "name": "name",
                    "description": "description",
                    "price": "base_price",
                    "stock": "stock",
                    "image": "image_url",
                    "status": "status",
                    "created_at": "created",
                },
                "transformations": {"status": {"1": "active", "0": "inactive"}},
            },
            {
                "source_table": "ceo_user",
                "target_collection": "leaders_auth",
                "field_mappings": {
                    "uid": "id",
                    "username": "username",
                    "email": "email",
                    "password": "password",
                    "phone": "phone",
                    "created_time": "created",
                },
                "transformations": {"password": "bcrypt_rehash"},
            },
        ],
    }

    with open("legacy-mapping.json.example", "w") as f:
        json.dump(sample_config, f, indent=2, ensure_ascii=False)

    print("已建立範例配置檔案: legacy-mapping.json.example")
    print("請複製為 legacy-mapping.json 並根據實際情況修改")


def main():
    """主函數"""
    if len(sys.argv) > 1 and sys.argv[1] == "--test":
        print("測試模式：顯示遷移配置")
        create_sample_mapping_file()
        return

    if len(sys.argv) > 1 and sys.argv[1] == "--create-config":
        create_sample_mapping_file()
        return

    # 檢查映射檔案是否存在
    if not os.path.exists("legacy-mapping.json"):
        print("錯誤: 找不到 legacy-mapping.json 檔案")
        print("請先建立配置檔案:")
        print("  python3 migrate-legacy-php-data.py --create-config")
        print("  cp legacy-mapping.json.example legacy-mapping.json")
        print("  # 編輯 legacy-mapping.json 設定實際資料庫連線資訊")
        sys.exit(1)

    # 載入配置
    config = load_mapping_config()
    print_migration_summary(config)

    print("\n=== 遷移準備完成 ===")
    print("請安裝必要依賴後執行完整遷移:")
    print("1. pip install mysql-connector-python psycopg2-binary python-dotenv")
    print("2. 設定 .env 檔案中的資料庫密碼")
    print("3. 執行完整遷移: python3 migrate-legacy-php-data.py --run")
    print("\n注意: 完整遷移功能需根據實際資料庫結構實作")


if __name__ == "__main__":
    main()
