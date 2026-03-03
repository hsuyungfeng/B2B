#!/usr/bin/env python3
"""
檢查 SQLite 資料庫結構
"""

import sqlite3
import sys
import os


def main():
    db_path = "pb_data/data.db"
    if not os.path.exists(db_path):
        db_path = "../pb_data/data.db"

    if not os.path.exists(db_path):
        print(f"錯誤: 找不到 SQLite 檔案 {db_path}")
        return

    print(f"讀取 SQLite 資料庫: {db_path}")
    print("=" * 50)

    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()

        # 取得所有表格
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
        tables = cursor.fetchall()

        print(f"找到 {len(tables)} 個表格:")
        for table in tables:
            table_name = table[0]
            print(f"\n表格: {table_name}")

            # 取得表格結構
            cursor.execute(f"PRAGMA table_info({table_name});")
            columns = cursor.fetchall()
            print(f"  欄位數: {len(columns)}")
            for col in columns:
                col_id, col_name, col_type, notnull, default_val, pk = col
                pk_flag = " (PK)" if pk else ""
                print(f"    {col_id}: {col_name} {col_type}{pk_flag}")

            # 取得記錄數
            cursor.execute(f"SELECT COUNT(*) FROM {table_name};")
            count = cursor.fetchone()[0]
            print(f"  記錄數: {count}")

        conn.close()
        print("=" * 50)
        print("檢查完成")

    except Exception as e:
        print(f"錯誤: {e}")
        import traceback

        traceback.print_exc()


if __name__ == "__main__":
    main()
