#!/bin/bash

# B2BC 類別初始化腳本
# 用於建立預設 B2B 類別資料

set -e

DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_USER="${DB_USER:-postgres}"
DB_PASS="${DB_PASS:-postgres}"
DB_NAME="${DB_NAME:-b2bc}"

export PGPASSWORD="$DB_PASS"

echo "=== B2BC 類別初始化腳本 ==="
echo "資料庫: $DB_NAME @ $DB_HOST:$DB_PORT"

# 建立類別函數
create_category() {
    local name=$1
    local parent_id=$2
    local level=$3
    local sort_order=$4
    
    if [ -n "$parent_id" ]; then
        # 子類別
        psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "
            INSERT INTO b2b_categories (name, \"parentId\", \"level\", \"sortOrder\", \"createdAt\")
            VALUES ('$name', '$parent_id', $level, $sort_order, NOW())
            ON CONFLICT DO NOTHING;
        " > /dev/null 2>&1
    else
        # 頂級類別
        psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "
            INSERT INTO b2b_categories (name, \"level\", \"sortOrder\", \"createdAt\")
            VALUES ('$name', $level, $sort_order, NOW())
            ON CONFLICT DO NOTHING;
        " > /dev/null 2>&1
    fi
}

echo ""
echo "--- 建立預設類別 ---"

# 頂級類別
create_category "生鮮蔬果" "" 1 1
create_category "零食飲料" "" 1 2
create_category "生活用品" "" 1 3
create_category "美妝保養" "" 1 4
create_category "母嬰用品" "" 1 5
create_category "服飾配件" "" 1 6
create_category "3C 數位" "" 1 7
create_category "居家傢俱" "" 1 8

# 取得類別 ID
get_category_id() {
    local name=$1
    psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -t -c "SELECT id FROM b2b_categories WHERE name='$name' AND \"level\"=1 LIMIT 1;" | tr -d ' '
}

# 子類別
FRESH_FRUITS=$(get_category_id "生鮮蔬果")
if [ -n "$FRESH_FRUITS" ]; then
    create_category "新鮮水果" "$FRESH_FRUITS" 2 1
    create_category "新鮮蔬菜" "$FRESH_FRUITS" 2 2
    create_category "肉類海鮮" "$FRESH_FRUITS" 2 3
    create_category "蛋奶豆製品" "$FRESH_FRUITS" 2 4
fi

SNACKS=$(get_category_id "零食飲料")
if [ -n "$SNACKS" ]; then
    create_category "餅乾糕點" "$SNACKS" 2 1
    create_category "糖果巧克力" "$SNACKS" 2 2
    create_category "沖泡飲品" "$SNACKS" 2 3
    create_category "瓶裝飲料" "$SNACKS" 2 4
fi

LIVING=$(get_category_id "生活用品")
if [ -n "$LIVING" ]; then
    create_category "廚房用品" "$LIVING" 2 1
    create_category "清潔用品" "$LIVING" 2 2
    create_category "紙品衛浴" "$LIVING" 2 3
    create_category "收納整理" "$LIVING" 2 4
fi

BEAUTY=$(get_category_id "美妝保養")
if [ -n "$BEAUTY" ]; then
    create_category "護膚品" "$BEAUTY" 2 1
    create_category "彩妝品" "$BEAUTY" 2 2
    create_category "美髮用品" "$BEAUTY" 2 3
    create_category "香水香氛" "$BEAUTY" 2 4
fi

echo ""
echo "--- 類別列表 ---"
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "
    SELECT 
        CASE WHEN \"level\" = 1 THEN name ELSE '  └ ' || name END as category_name,
        \"level\",
        \"sortOrder\"
    FROM b2b_categories 
    ORDER BY \"sortOrder\", \"level\";
"

echo ""
echo "=== 初始化完成 ==="
echo "已建立 $(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -t -c 'SELECT COUNT(*) FROM b2b_categories;' | tr -d ' ') 個類別"
